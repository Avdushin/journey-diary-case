import { Button, Card, Group, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { JourneyCard } from '../components/JourneyCard';
import { api } from '../api/client';
import type { Journey } from '../types';

export function ExplorePage() {
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load(q = query) {
    setLoading(true);
    setError('');
    try {
      setJourneys(await api.listPublicJourneys(q));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить путешествия');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Stack gap="xl">
      <Card className="hero-gradient" radius="xl" p="xl" withBorder>
        <Stack gap="sm">
          <Title order={1}>Открывайте маршруты других путешественников</Title>
          <Text c="dimmed" maw={720}>
            Делитесь заметками, стоимостью поездки, геопозицией, культурными местами и личными оценками безопасности, транспорта и природы.
          </Text>
          <Group align="flex-end" mt="md">
            <TextInput
              label="Поиск"
              placeholder="Страна, город, название или описание"
              leftSection={<IconSearch size={16} />}
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              style={{ flex: 1 }}
            />
            <Button onClick={() => load(query)}>Найти</Button>
          </Group>
        </Stack>
      </Card>

      {error && <Text c="red">{error}</Text>}
      {loading ? (
        <Text>Загрузка...</Text>
      ) : journeys.length === 0 ? (
        <Card withBorder radius="lg" p="xl">
          <Text c="dimmed">Публичных путешествий пока нет. Создайте первую запись после регистрации.</Text>
        </Card>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
          {journeys.map((journey) => <JourneyCard key={journey.id} journey={journey} />)}
        </SimpleGrid>
      )}
    </Stack>
  );
}
