import { ActionIcon, Button, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { JourneyCard } from '../components/JourneyCard';
import { useAuth } from '../providers/AuthProvider';
import type { Journey } from '../types';

export function MyJourneysPage() {
  const { token } = useAuth();
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      setJourneys(await api.listMyJourneys(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить мои путешествия');
    } finally {
      setLoading(false);
    }
  }

  async function remove(id: number) {
    if (!token) return;
    if (!confirm('Удалить путешествие?')) return;
    await api.deleteJourney(token, id);
    setJourneys((items) => items.filter((item) => item.id !== id));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <Stack>
      <Group justify="space-between">
        <div>
          <Title order={1}>Мои путешествия</Title>
          <Text c="dimmed">Здесь можно редактировать и удалять свои записи.</Text>
        </div>
        <Button component={Link} to="/new">Добавить путешествие</Button>
      </Group>

      {error && <Text c="red">{error}</Text>}
      {loading ? (
        <Text>Загрузка...</Text>
      ) : journeys.length === 0 ? (
        <Text c="dimmed">Вы ещё не добавили ни одного путешествия.</Text>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
          {journeys.map((journey) => (
            <JourneyCard
              key={journey.id}
              journey={journey}
              actions={
                <Group gap={4}>
                  <ActionIcon component={Link} to={`/edit/${journey.id}`} variant="light" aria-label="Редактировать">
                    <IconEdit size={18} />
                  </ActionIcon>
                  <ActionIcon color="red" variant="light" aria-label="Удалить" onClick={() => remove(journey.id)}>
                    <IconTrash size={18} />
                  </ActionIcon>
                </Group>
              }
            />
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}
