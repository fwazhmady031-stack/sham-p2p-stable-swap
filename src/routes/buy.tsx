import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/buy")({ beforeLoad: () => { throw redirect({ to: "/market", statusCode: 301 }); } });
