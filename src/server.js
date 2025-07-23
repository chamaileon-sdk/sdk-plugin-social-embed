import express from "express";
import nconf from "nconf";
import cors from "cors";
import bodyParser from "body-parser";
import cookieParser from "cookie-parser";
import { createTerminus } from "@godaddy/terminus";

nconf.argv().file({ file: "config.json" || "./config.json" });
const app = express();
const configFile = nconf.get();

const corsOptions = {
	origin: (origin, callback) => {
		if (!origin) return callback(null, true);

		if (configFile.corsWhiteList.indexOf(origin) !== -1) callback(null, true);
		else {
			console.error(`Origin ${origin} allowed by CORS`);
			callback(new Error("Not allowed by CORS"));
		}
	},
	credentials: true,
};

app.use(express.json({ limit: "10mb" }));

app.disable("x-powered-by");
app.use(bodyParser.urlencoded({
	extended: true,
	limit: "10mb",
	parameterLimit: 20000,
}));

app.use(bodyParser.json({
	limit: "10mb",
}));

app.use(cors({
	origin: true,
	credentials: true,
}));

app.use(cookieParser(configFile.secret));

let server;

const startServer = () => {
	if (!configFile.port) {
		console.warn("ExpressServer: Can't start a server without a defined port");
		return;
	}
	return new Promise((resolve, reject) => {
		server = app.listen(configFile.port, (err) => {
			if (err) {
				console.error("ExpressServer: Error while starting server:", err);
				reject(new Error(err));
				return;
			}

			console.info(`ExpressServer: Server is listening on port ${configFile.port}`);
			app.emit("serverIsListening", null);
			resolve();
		});
		// Source: https://adamcrowder.net/posts/node-express-api-and-aws-alb-502/
		server.keepAliveTimeout = 65000; // Ensure all inactive connections are terminated by the ALB, by setting this a few seconds higher than the ALB idle timeout
		server.headersTimeout = 66000; // Ensure the headersTimeout is set higher than the keepAliveTimeout due to this nodejs regression bug: https://github.com/nodejs/node/issues/27363

		createTerminus(server, {
			timeout: 70000,
		});
	});
};

export {
	app,
	startServer,
	corsOptions,
};
