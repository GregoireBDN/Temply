import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Progress,
  Switch,
} from '@temply/ui'
import { InfoIcon, PlusIcon } from 'lucide-react'

const meta = {
  title: 'Allure/Écran type',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta

const rows = [
  { name: 'Réunion de lancement', detail: 'Lundi, 9 h 30', state: 'success' },
  { name: 'Relire le devis', detail: 'Mercredi, 14 h', state: 'warning' },
  { name: 'Appeler l’atelier', detail: 'En retard', state: 'danger' },
] as const
const words = { success: 'Prêt', warning: 'À voir', danger: 'Urgent' }

function Week() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cette semaine</CardTitle>
        <CardDescription>3 choses à faire</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={64} aria-label="Avancement de la semaine" />
        <ul className="divide-border divide-y">
          {rows.map((row) => (
            <li key={row.name} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{row.name}</p>
                <p className="text-muted-foreground text-sm">{row.detail}</p>
              </div>
              <Badge variant={row.state}>{words[row.state]}</Badge>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="gap-2">
        <Button size="lg">Tout voir</Button>
        <Button size="lg" variant="secondary">
          Plus tard
        </Button>
      </CardFooter>
    </Card>
  )
}

function Settings() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Réglages</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <Field>
          <FieldLabel htmlFor="look-name">Nom</FieldLabel>
          <Input id="look-name" defaultValue="Camille" />
          <FieldDescription>Visible par votre équipe.</FieldDescription>
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor="look-email">Email</FieldLabel>
          <Input id="look-email" defaultValue="camille@" aria-invalid />
          <FieldError>Cet email n’est pas valide.</FieldError>
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor="look-switch">Notifications</FieldLabel>
          <Switch id="look-switch" defaultChecked />
        </Field>
      </CardContent>
      <CardFooter className="gap-2">
        <Button size="lg">Enregistrer</Button>
        <Button size="lg" variant="danger" ghost>
          Supprimer
        </Button>
      </CardFooter>
    </Card>
  )
}

/** The main components together: what to look at to judge a look. */
export const Screen: StoryObj = {
  render: () => (
    <main className="bg-background min-h-svh px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              Bonjour Camille
            </h1>
            <p className="text-muted-foreground">Mardi 14 avril</p>
          </div>
          <Button size="lg" iconStart={<PlusIcon />}>
            Ajouter
          </Button>
        </header>
        <Alert>
          <InfoIcon />
          <AlertTitle>Votre essai se termine bientôt</AlertTitle>
          <AlertDescription>Il reste 4 jours.</AlertDescription>
        </Alert>
        <div className="grid items-start gap-6 md:grid-cols-2">
          <Week />
          <Settings />
        </div>
      </div>
    </main>
  ),
}
