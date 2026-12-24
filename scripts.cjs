// Check the Postman collection against the local server without writing data.
const { item } = require("./postman/Practica.postman_collection.json");
async function check() {
  for (const { request } of item.filter(
    (x) => x.request.method === "GET" && !x.request.url.includes("{{id}}"),
  )) {
    const response = await fetch(
      request.url.replace(
        "{{origin}}",
        process.env.APP_ORIGIN || "http://localhost:3000",
      ),
    );
    const expected = /\/(catalog|session)$/.test(request.url) ? 200 : 401;
    if (response.status !== expected)
      throw Error(request.url + " returned " + response.status);
    console.log(response.status, request.url);
  }
}
check();
