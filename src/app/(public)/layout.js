import Header from '@/Children/Header'
import Footer from '@/Children/Footer'

export default function PublicLayout({ children }) {
  return <><Header /><main style={{ paddingTop: '100px' }}>{children}</main><Footer /></>
}
