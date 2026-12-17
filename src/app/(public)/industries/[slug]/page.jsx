import { notFound } from 'next/navigation'
import industriesData from '../../../Data/industries.json'
import IndustryContent from './IndustryContent'

const industryNameFor = (slug) =>
  Object.hasOwn(industriesData.industrySlugMap, slug) ? industriesData.industrySlugMap[slug] : null

export function generateStaticParams() {
  return Object.keys(industriesData.industrySlugMap).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const industryName = industryNameFor(slug)
  if (!industryName) return { title: 'Industry not found' }
  const data = industriesData.industries[industryName]
  return {
    title: `${industryName} | DigitalAdda`,
    description: data.hero.description,
  }
}

export default async function IndustryPage({ params }) {
  const { slug } = await params
  const industryName = industryNameFor(slug)
  if (!industryName || !Object.hasOwn(industriesData.industries, industryName)) notFound()
  return <IndustryContent industryName={industryName} />
}
