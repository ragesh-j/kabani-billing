import { Router } from "express";
import { validate } from "../middleware/validate";
import { login, me, register, loginSchema, registerSchema } from "../controllers/auth.controller";

export const authRouter = Router();

authRouter.post("/register", validate(registerSchema), register);
authRouter.post("/login", validate(loginSchema), login);
authRouter.get("/me", me);