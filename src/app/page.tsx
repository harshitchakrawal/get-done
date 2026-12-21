"use client";

import dynamic from "next/dynamic";

// Tasks depend on the user's local date and their signed-in session,
// so the app renders only in the browser.
const TodoApp = dynamic(() => import("@/components/TodoApp"), { ssr: false });

export default function Home() {
  return <TodoApp />;
}
