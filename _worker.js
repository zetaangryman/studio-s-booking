const TIMES = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30", "18:00"];

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API: Učitavanje zauzetih termina
    if (url.pathname === "/api/bookings" && request.method === "GET") {
      const date = url.searchParams.get("date");
      if (!date) {
        return jsonResponse({ error: "Nedostaje datum." }, 400);
      }
      if (!env.BOOKINGS_KV) {
        return jsonResponse({ error: "Nije povezan BOOKINGS_KV namespace." }, 500);
      }

      const key = `bookings:${date}`;
      const existing = (await env.BOOKINGS_KV.get(key, { type: "json" })) || [];
      return jsonResponse({
        date,
        bookedTimes: existing.map((item) => item.time),
        count: existing.length
      });
    }

    // API: Upis nove rezervacije
    if (url.pathname === "/api/bookings" && request.method === "POST") {
      if (!env.BOOKINGS_KV) {
        return jsonResponse({ error: "Nije povezan BOOKINGS_KV namespace." }, 500);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: "Neispravan JSON format." }, 400);
      }

      const date = (body.date || "").trim();
      const time = (body.time || "").trim();
      const name = (body.name || "").trim();
      const phone = (body.phone || "").trim();
      const services = Array.isArray(body.services) ? body.services : [];

      if (!date || !time || !name || !phone || services.length === 0) {
        return jsonResponse({ error: "Popuni sva polja i izaberi barem jednu uslugu." }, 400);
      }
      if (!TIMES.includes(time)) {
        return jsonResponse({ error: "Nepostojeći termin." }, 400);
      }

      const key = `bookings:${date}`;
      const existing = (await env.BOOKINGS_KV.get(key, { type: "json" })) || [];

      if (existing.some((item) => item.time === time)) {
        return jsonResponse(
          { error: "Ovaj termin je već zauzet za izabrani datum.", bookedTimes: existing.map((x) => x.time) },
          409
        );
      }

      const newBooking = {
        id: crypto.randomUUID(),
        date,
        time,
        name,
        phone,
        services,
        createdAt: new Date().toISOString()
      };

      existing.push(newBooking);
      await env.BOOKINGS_KV.put(key, JSON.stringify(existing));

      return jsonResponse({
        ok: true,
        booking: {
          id: newBooking.id,
          date: newBooking.date,
          time: newBooking.time,
          name: newBooking.name,
          services: newBooking.services
        },
        bookedTimes: existing.map((item) => item.time)
      }, 201);
    }

    // Sve ostalo (index.html, style.css, app.js) poslužuje iz foldera
    return env.ASSETS.fetch(request);
  }
};
