import { Redirect } from 'expo-router';

// This legacy route previously contained an unrelated Sociality screen.
// Keep the URL stable while returning visitors to the SHOFT marketplace.
export default function LegacyPageRedirect() {
  return <Redirect href="/" />;
}
