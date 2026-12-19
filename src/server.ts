import app from "./app.ts";

const PORT = Number(process.env.PORT ?? 3000);

const server = app.listen(PORT, () => {
    console.log(`Financial API running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on("SIGINT", () => {
    console.log("Shutting down server...");

    server.close(() => {
        console.log("server closed");
        process.exit(0);
    });
});