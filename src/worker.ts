const Worker = {
  fetch(): Response {
    const body = JSON.stringify({
      error: { code: "not_found", message: "Route not found." },
    });
    return new Response(body, {
      status: 404,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
};

export default Worker;
