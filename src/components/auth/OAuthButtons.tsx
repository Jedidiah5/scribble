"use client";

import { GoogleSignInButton } from "./GoogleSignInButton";
import { OAuthButton } from "./OAuthButton";

export function OAuthButtons({ nextPath }: { nextPath: string }) {
  return (
    <div className="flex flex-col gap-3">
      <GoogleSignInButton nextPath={nextPath} />
      <OAuthButton provider="apple" nextPath={nextPath} />
    </div>
  );
}
