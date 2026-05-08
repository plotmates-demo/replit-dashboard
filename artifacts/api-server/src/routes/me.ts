import { Router, type IRouter } from "express";
import { GetMeResponse } from "@workspace/api-zod";
import { requireAuth, isAdmin } from "../lib/auth";

const router: IRouter = Router();

router.get("/me", requireAuth, (req, res) => {
  const user = req.authUser!;
  const data = GetMeResponse.parse({
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    fullName: user.fullName,
    isAdmin: isAdmin(user.email),
  });
  res.json(data);
});

export default router;
