
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function AuthGuard({ children }) {
  const pathname = usePathname();
  const router = useRouter();

  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (pathname === "/login") {
      if (token) {
        router.replace("/");
      } else {
        setIsAuthorized(true);
      }
      return;
    }

    if (!token) {
      setIsAuthorized(false);
      router.replace("/login");
      return;
    }

    setIsAuthorized(true);
  }, [pathname, router]);

  if (pathname === "/login") {
    return children;
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-400">
            Checking authentication...
          </p>
        </div>
      </div>
    );
  }

  return children;
}
