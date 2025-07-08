import { app, startServer, corsOptions } from "./utils/server.js";
import { getYtThumbnail, getIgThumbnail } from "./utils/getImage.js";
import cors from "cors";

app.get("/youtube", cors(corsOptions), async (req, res) => {
	try {
		const { id, resolution } = req.query;
		if (!id) throw new Error("Video ID is required");
		const imageFile = await getYtThumbnail(id, resolution);
		if (!imageFile) throw new Error("Image could not be generated.");
		res.setHeader("Content-Type", "image/jpeg");
		res.setHeader("Content-Length", imageFile.length);
		res.send(imageFile);
	} catch (error) {
		console.error("Error fetching YouTube thumbnail:", error);
		return res.status(500).send("Something went wrong while fetching the YouTube thumbnail.");
	}
});

app.get("/instagram", cors(corsOptions), async (req, res) => {
	try {
		const { id, resolution } = req.query;
		if (!id) throw new Error("Post ID is required");
		const imageFile = await getIgThumbnail(id, resolution);
		if (!imageFile) throw new Error("Image could not be generated.");
		res.setHeader("Content-Type", "image/jpeg");
		res.setHeader("Content-Length", imageFile.length);
		res.send(imageFile);
	} catch (error) {
		console.error("Error fetching Instagram thumbnail:", error);
		return res.status(500).send("Something went wrong while fetching the Instagram thumbnail.");
	}
});

startServer();
