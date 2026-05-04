import { Outlet } from "react-router-dom";

export function AuthLayout(): React.ReactElement {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-10 h-96 w-96 rounded-full bg-violet-600/25 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-blue-600/20 blur-[100px]" />
      </div>
      <Outlet />
    </div>
  );
}
