"use client";

import { createAuthClient } from "better-auth/react";

// Same-origin requests; never expose the database connection or auth secret.
export const authClient = createAuthClient();
