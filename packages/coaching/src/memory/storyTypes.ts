// Story types for this package. `@storybook/react-vite` is not a dependency of this package (the rule is that
// domain packages add no dependencies), so the stories use these local types. Storybook reads the object shape
// at runtime and ignores the types, so the stories are unaffected.
import type { ComponentProps, ComponentType, ReactNode } from "react";

type Decorator = (Story: () => ReactNode) => ReactNode;

export type StoryMeta<C extends ComponentType<any>> = {
  title: string;
  component: C;
  args?: Partial<ComponentProps<C>>;
  decorators?: Decorator[];
  render?: (args: ComponentProps<C>) => ReactNode;
};

export type StoryObj<C extends ComponentType<any>> = {
  args?: Partial<ComponentProps<C>>;
  decorators?: Decorator[];
  render?: (args: ComponentProps<C>) => ReactNode;
};
