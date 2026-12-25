import { ReviewedAction } from "./ReviewedAction";

export default {
  title: "Training/Components/ReviewedAction",
  component: ReviewedAction,
  args: {
    openLabel: "Remove from Alex Chen",
    title: 'Remove "Spring build" from Alex Chen?',
    body: "Its 155 workouts come out of Alex Chen's week straight away. This cannot be undone.",
    confirmLabel: "Yes, remove from Alex Chen",
    onConfirm: () => undefined,
  },
};

export const Default = {};

export const Loading = { args: { loading: true } };

export const Disabled = { args: { disabled: true } };
