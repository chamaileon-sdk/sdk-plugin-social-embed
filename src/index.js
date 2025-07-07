import { app, startServer, corsOptions } from "./utils/server.js";
import cors from "cors";

app.get("/", cors(corsOptions), (req, res) => {
	res.send("Hello");
});

startServer();
