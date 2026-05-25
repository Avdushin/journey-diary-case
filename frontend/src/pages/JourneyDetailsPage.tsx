import { Badge, Button, Card, Divider, Group, Image, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconCash, IconExternalLink, IconMapPin, IconShieldCheck, IconTrees } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../providers/AuthProvider';
import type { Journey } from '../types';

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <Card withBorder radius="lg" p="md">
      <Title order={4}>{title}</Title>
      {items.length === 0 ? (
        <Text c="dimmed" size="sm">Нет данных</Text>
      ) : (
        <Stack gap={4} mt="xs">
          {items.map((item) => <Text key={item}>• {item}</Text>)}
        </Stack>
      )}
    </Card>
  );
}

export function JourneyDetailsPage() {
  const params = useParams();
  const { token, user } = useAuth();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const id = Number(params.id);
    if (!id) return;
    api.getJourney(id, token)
      .then(setJourney)
      .catch((err) => setError(err instanceof Error ? err.message : 'Не удалось открыть путешествие'));
  }, [params.id, token]);

  if (error) {
    return <Text c="red">{error}</Text>;
  }
  if (!journey) {
    return <Text>Загрузка...</Text>;
  }

  const mapUrl = journey.latitude !== null && journey.longitude !== null
    ? `https://www.google.com/maps/search/?api=1&query=${journey.latitude},${journey.longitude}`
    : null;
  const isOwner = user?.id === journey.userId;

  return (
    <Stack gap="lg">
      <Card radius="xl" p="xl" withBorder className="hero-gradient">
        <Group justify="space-between" align="flex-start">
          <Stack gap="xs">
            <Group gap="xs">
              <Badge color={journey.isPublic ? 'green' : 'gray'}>{journey.isPublic ? 'Публично' : 'Приватно'}</Badge>
              <Badge variant="light">Автор: {journey.authorName}</Badge>
            </Group>
            <Title order={1}>{journey.title}</Title>
            <Text c="dimmed">
              <IconMapPin size={16} style={{ verticalAlign: 'middle' }} /> {[journey.city, journey.country].filter(Boolean).join(', ') || 'Локация не указана'}
            </Text>
          </Stack>
          {isOwner && <Button component={Link} to={`/edit/${journey.id}`}>Редактировать</Button>}
        </Group>
      </Card>

      {journey.images.length > 0 && (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
          {journey.images.map((src) => (
            <Image key={src} src={src} alt={journey.title} radius="lg" h={220} fit="cover" fallbackSrc="https://placehold.co/600x400?text=Journey" />
          ))}
        </SimpleGrid>
      )}

      <Card withBorder radius="lg" p="lg">
        <Title order={3}>Описание</Title>
        <Text mt="sm" style={{ whiteSpace: 'pre-wrap' }}>{journey.description || 'Описание пока не добавлено.'}</Text>
        <Divider my="md" />
        <Group gap="sm">
          <Badge size="lg" leftSection={<IconCash size={16} />}>
            {Number(journey.cost).toLocaleString('ru-RU')} {journey.currency}
          </Badge>
          <Badge size="lg" leftSection={<IconShieldCheck size={16} />}>Безопасность {journey.safetyRating}/10</Badge>
          <Badge size="lg">Транспорт {journey.transportRating}/10</Badge>
          <Badge size="lg">Людность {journey.crowdRating}/10</Badge>
          <Badge size="lg" leftSection={<IconTrees size={16} />}>Природа {journey.natureRating}/10</Badge>
        </Group>
        {mapUrl && (
          <Button mt="md" component="a" href={mapUrl} target="_blank" rel="noreferrer" variant="light" leftSection={<IconExternalLink size={16} />}>
            Открыть геопозицию на карте
          </Button>
        )}
      </Card>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <ListBlock title="Культурное наследие" items={journey.heritageSites} />
        <ListBlock title="Места для посещения" items={journey.placesToVisit} />
      </SimpleGrid>
    </Stack>
  );
}
