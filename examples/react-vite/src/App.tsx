import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  Input
} from "@lumen/ui";

export function App() {
  const [name, setName] = useState("");
  const [greeting, setGreeting] = useState("");

  return (
    <main className="min-h-screen bg-[var(--color-background-default)] p-[var(--spacing-24)] font-interface">
      <Container size="md">
        <Card>
          <CardHeader>
            <Badge status="light-blue">Lumen</Badge>
            <CardTitle>Your first Lumen screen</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="flex gap-[var(--spacing-8)]"
              onSubmit={(event) => {
                event.preventDefault();
                setGreeting(name ? `Hello, ${name}.` : "");
              }}
            >
              <Input
                aria-label="Your name"
                placeholder="Your name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <Button type="submit">Say hello</Button>
            </form>
            <p aria-live="polite" className="mt-[var(--spacing-12)] text-body-md">
              {greeting}
            </p>
          </CardContent>
        </Card>
      </Container>
    </main>
  );
}
