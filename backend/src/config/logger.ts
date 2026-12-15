import winston from "winston";
import { env } from "./env";

export const logger = winston.createLogger({
  level: env.NODE_ENV === "production" ? "info" : env.NODE_ENV === "test" ? "warn" : "debug",
  format:
    env.NODE_ENV === "production"
      ? winston.format.combine(winston.format.timestamp(), winston.format.errors({ stack: true }), winston.format.json())
      : winston.format.combine(
          winston.format.colorize(),
          winston.format.timestamp({ format: "HH:mm:ss" }),
          winston.format.errors({ stack: true }),
          winston.format.printf(({ timestamp, level, message, stack, ...rest }) => {
            const extra = Object.keys(rest).length ? " " + JSON.stringify(rest) : "";
            return `${timestamp} ${level} ${message}${extra}${stack ? "\n" + stack : ""}`;
          }),
        ),
  transports: [new winston.transports.Console()],
});
