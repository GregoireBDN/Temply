import { Stack } from 'expo-router'

export default function AuthLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="sign-up" options={{ title: 'Créer un compte' }} />
      <Stack.Screen name="second-step" options={{ title: 'Votre code' }} />
      <Stack.Screen
        name="forgot-password"
        options={{ title: 'Mot de passe oublié' }}
      />
      <Stack.Screen
        name="new-password"
        options={{ title: 'Nouveau mot de passe' }}
      />
    </Stack>
  )
}
