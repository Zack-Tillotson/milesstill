import { List, Text } from "@mantine/core";

// Creating the key happens in Garmin Connect, outside this app. Steps are kept short and plain.
export function ConnectSteps() {
  return (
    <Text component="div">
      <Text fw={600} mb="xs" component="p">
        Get a Personal API key
      </Text>
      <List type="ordered" spacing="xs">
        <List.Item>Sign in to Garmin Connect on a computer.</List.Item>
        <List.Item>In your account settings, find the Personal API key section and create a new key.</List.Item>
        <List.Item>Choose how long the key lasts: 30, 90, 180 days or one year.</List.Item>
        <List.Item>Copy the key now. Garmin shows it only once.</List.Item>
        <List.Item>Paste it below and connect.</List.Item>
      </List>
    </Text>
  );
}
