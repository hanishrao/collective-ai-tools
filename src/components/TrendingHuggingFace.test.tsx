import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import TrendingHuggingFace from './TrendingHuggingFace';

describe('TrendingHuggingFace', () => {
  it('renders ranked rows with stats, updated time, and attribution', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          title: 'Hugging Face Trending Datasets',
          source: 'https://huggingface.co/datasets?sort=trending',
          updated_at: '2026-12-23T08:09:54.203091+00:00',
          items: [
            {
              rank: 1,
              id: 'google/example-dataset',
              url: 'https://huggingface.co/datasets/google/example-dataset',
              downloads_30d: 808756,
              likes: 1122,
              trending_score: 108,
              licenses: ['cc-by-4.0'],
              task_categories: ['question-answering'],
              tags: [],
            },
          ],
        }),
      })),
    );

    render(<TrendingHuggingFace kind="datasets" />);

    expect(await screen.findByText('google/example-dataset')).toBeInTheDocument();
    expect(screen.getByText(/808,756 downloads \(30d\)/)).toBeInTheDocument();
    expect(screen.getByText(/1,122 likes/)).toBeInTheDocument();
    expect(screen.getByText(/trending 108/)).toBeInTheDocument();
    expect(screen.getByText(/question-answering · license cc-by-4.0/)).toBeInTheDocument();
    expect(screen.getByText(/Updated/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'hanishrao/trending-collection' })).toHaveAttribute(
      'href',
      'https://github.com/hanishrao/trending-collection',
    );
  });
});
