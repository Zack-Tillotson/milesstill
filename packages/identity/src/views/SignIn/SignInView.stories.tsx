import { SignInView } from "./SignInView";

// Plain story objects: this package has no Storybook types dependency (stories are type-checked here).
export default {
  title: "Identity/Views/SignIn",
  component: SignInView,
  args: {
    status: "signed-out",
    error: null,
    onSignIn: () => undefined,
    onSignedIn: () => undefined,
  },
};

export const SignedOut = {};

export const Loading = {
  args: { status: "loading" },
};

export const SignInFailed = {
  args: { error: "Google sign-in isn't turned on for this project." },
};

// The view calls onSignedIn; the app then sends the person to /app/.
export const SignedIn = {
  args: { status: "signed-in" },
};
