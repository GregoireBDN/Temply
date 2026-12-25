import { Button, Card, Text, space } from '@temply/ui-native'
import { setStringAsync } from 'expo-clipboard'
import { usePreventRemove, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, StyleSheet, View } from 'react-native'

/** Shown this once: leaving any other way than « C’est noté » asks first. */
export function RecoveryCodes({ codes }: { codes: string[] }) {
  const router = useRouter()
  const [kept, setKept] = useState(false)
  const [copied, setCopied] = useState(false)

  usePreventRemove(!kept, () =>
    Alert.alert('Avez-vous gardé vos codes ?', 'Ils ne s’afficheront plus.', [
      { text: 'Pas encore', style: 'cancel' },
      { text: 'C’est noté', onPress: () => setKept(true) },
    ]),
  )
  useEffect(() => {
    if (kept) router.back()
  }, [kept, router])

  async function copy() {
    const done = await setStringAsync(codes.join('\n'))
    setCopied(done)
    return done
  }

  return (
    <>
      <Text tone="muted">
        Affichés une seule fois, pour le jour où vous perdez votre téléphone.
      </Text>
      <Card>
        <View style={styles.codes}>
          {codes.map((code) => (
            <Text key={code} selectable style={styles.code}>
              {code}
            </Text>
          ))}
        </View>
      </Card>
      <View style={styles.actions}>
        <Button variant="secondary" onPress={copy}>
          {copied ? 'Copié' : 'Copier'}
        </Button>
        <Button onPress={() => setKept(true)}>C’est noté</Button>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  codes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: space.xl,
    rowGap: space.md,
  },
  code: { fontVariant: ['tabular-nums'], textAlign: 'center' },
  actions: { gap: space.sm },
})
