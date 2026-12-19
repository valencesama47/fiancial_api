import { MemoryStore } from "@egide-js/core";
import { createEgide } from "@egide-js/express";
import { identifyToken } from "./services/auth.service.ts";

export interface ApiUser {
  id: string;
  // Kept so that logout can revoke the session: handlers only receive user and input.
  token: string;
}

export function createSecurity() {
  const hashKey = process.env.EGIDE_HASH_KEY;

  if (!hashKey || Buffer.byteLength(hashKey, "utf8") < 32) {
    throw new Error("Invalid EGIDE_HASH_KEY");
  }

  return createEgide<ApiUser>({
    mode: process.env.EGIDE_MODE === "observe" ? "observe" : "enforce",

    store: new MemoryStore(),

    hashKey,

    trustProxy: false,

    ipLimit: {
      max: 300,
      per: "1m",
    },

    identify: (req) => {
      const authorization = req.headers.authorization;

      if(!authorization?.startsWith("Bearer ")) {
        return null;
      }

      const token = authorization.slice(7);

      if(!token) return null
      
      const user = identifyToken(token);

      if(!user)return null

      return { id: user.id, token };
    },
  });
}
