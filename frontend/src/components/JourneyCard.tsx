import type { ReactNode } from 'react';
import { Badge, Button, Card, Group, Image, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconCash, IconMapPin, IconStar } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import type { Journey } from '../types';

export function JourneyCard({ journey, actions }: { journey: Journey; actions?: ReactNode }) {
  const hasImages = journey.images.length > 0;
  const place = [journey.city, journey.country].filter(Boolean).join(', ');

  return (
    <Card withBorder radius="lg" shadow="sm" p="lg">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start">
          <div>
            <Group gap="xs" mb={6}>
              <Badge variant={journey.isPublic ? 'light' : 'outline'} color={journey.isPublic ? 'green' : 'gray'}>
                {journey.isPublic ? 'Публично' : 'Приватно'}
              </Badge>
              <Badge variant="light">{journey.authorName}</Badge>
            </Group>
            <Title order={3}>{journey.title}</Title>
            {place && (
              <Text size="sm" c="dimmed" mt={4}>
                <IconMapPin size={15} style={{ verticalAlign: 'middle' }} /> {place}
              </Text>
            )}
          </div>
          {actions}
        </Group>

        {hasImages && (
          <SimpleGrid cols={{ base: 1, sm: Math.min(journey.images.length, 3) }} spacing="sm">
            {journey.images.slice(0, 3).map((src) => (
              <Image key={src} src={src} alt={journey.title} radius="md" h={150} fit="cover" fallbackSrc="https://placehold.co/600x400?text=Journey" />
            ))}
          </SimpleGrid>
        )}

        <Text lineClamp={3}>{journey.description || 'Автор пока не добавил описание путешествия.'}</Text>

        <Group gap="xs">
          <Badge leftSection={<IconCash size={14} />} variant="light">
            {Number(journey.cost).toLocaleString('ru-RU')} {journey.currency}
          </Badge>
          <Badge leftSection={<IconStar size={14} />} variant="light">
            Безопасность {journey.safetyRating}/10
          </Badge>
          <Badge variant="light">Транспорт {journey.transportRating}/10</Badge>
        </Group>

        <Group justify="space-between">
          <Text size="xs" c="dimmed">
            Создано: {new Date(journey.createdAt).toLocaleDateString('ru-RU')}
          </Text>
          <Button component={Link} to={`/journeys/${journey.id}`} variant="subtle">
            Подробнее
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
