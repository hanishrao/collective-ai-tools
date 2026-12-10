import { Link } from 'react-router-dom';
import SEO from './SEO';
import { ABOUT, GITHUB_URL, PAGES, SITE } from '../../ssr/site-content.mjs';
import {
  aboutPageJsonLd,
  breadcrumbJsonLd,
} from '../../ssr/structured-data.mjs';

const DESCRIPTION =
  'Collective AI Tools is an open-source, community-curated directory of AI tools, MCP servers, prompts, and agent skills.';

export default function AboutPage() {
  return (
    <>
      <SEO
        title='About Collective AI Tools | Open-Source AI Tools Directory'
        description={DESCRIPTION}
        url={`${SITE}/about`}
        structuredData={[
          aboutPageJsonLd(),
          breadcrumbJsonLd([{ name: 'About', path: '/about' }]),
        ]}
      />
      <div className='mx-auto max-w-3xl px-4 py-12 text-gray-900 sm:px-6 dark:text-white'>
        <h1 className='text-4xl font-bold tracking-tight'>{ABOUT.title}</h1>
        <p className='mt-4 text-lg leading-relaxed text-gray-600 dark:text-gray-300'>
          {ABOUT.lead}
        </p>

        <h2 className='mt-10 text-2xl font-semibold'>
          {ABOUT.featuresHeading}
        </h2>
        <ul className='mt-4 space-y-3'>
          {PAGES.map(item => (
            <li key={item.path} className='text-gray-600 dark:text-gray-300'>
              <Link
                to={item.path}
                className='font-medium text-blue-600 hover:underline dark:text-blue-400'
              >
                {item.name}
              </Link>
              : {item.description}
            </li>
          ))}
        </ul>

        <h2 className='mt-10 text-2xl font-semibold'>
          {ABOUT.openSourceHeading}
        </h2>
        <ul className='mt-4 list-disc space-y-2 pl-6 text-gray-600 dark:text-gray-300'>
          {ABOUT.openSource.map(line => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        <p className='mt-10 text-gray-600 dark:text-gray-300'>
          <Link
            to='/faq'
            className='text-blue-600 hover:underline dark:text-blue-400'
          >
            Read the FAQ
          </Link>{' '}
          or{' '}
          <a
            href={GITHUB_URL}
            rel='noopener noreferrer'
            className='text-blue-600 hover:underline dark:text-blue-400'
          >
            view the source on GitHub
          </a>
          .
        </p>
      </div>
    </>
  );
}
