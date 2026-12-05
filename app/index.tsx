import { Redirect } from 'expo-router';
import { useStore } from '../src/store';

export default function Index() {
  const session = useStore((state) => state.session);
  return <Redirect href={session ? '/(tabs)' : '/onboarding'} />;
}
