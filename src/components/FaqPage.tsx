import SEO from './SEO';
import { FAQ_ITEMS, FAQ_TITLE, SITE } from '../../ssr/site-content.mjs';
import { breadcrumbJsonLd, faqPageJsonLd } from '../../ssr/structured-data.mjs';

const DESCRIPTION =
  'Answers about Collective AI Tools: what it lists, MCP servers, how to submit a tool, the leaderboard, and open-source licensing.';

export default function FaqPage() {
  return (
    <>
      <SEO
        title='FAQ | Collective AI Tools'
        description={DESCRIPTION}
        url={`${SITE}/faq`}
        structuredData={[
          faqPageJsonLd(),
          breadcrumbJsonLd([{ name: 'FAQ', path: '/faq' }]),
        ]}
      />
      <div className='mx-auto max-w-3xl px-4 py-12 text-gray-900 sm:px-6 dark:text-white'>
        <h1 className='text-4xl font-bold tracking-tight'>{FAQ_TITLE}</h1>
        <div className='mt-8 space-y-8'>
          {FAQ_ITEMS.map(item => (
            <section key={item.question}>
              <h2 className='text-xl font-semibold'>{item.question}</h2>
              <p className='mt-2 leading-relaxed text-gray-600 dark:text-gray-300'>
                {item.answer}
              </p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
