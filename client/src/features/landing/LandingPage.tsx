import { Link } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { Illustration } from '../../components/Illustration';
import { useAuth } from '../auth/AuthContext';
import heroNotebooks from '../../assets/illustrations/hero-notebooks.svg?raw';
import marginStar from '../../assets/illustrations/margin-star.svg?raw';
import paperPlane from '../../assets/illustrations/paper-plane.svg?raw';
import useVacation from '../../assets/illustrations/use-vacation.svg?raw';
import useJournal from '../../assets/illustrations/use-journal.svg?raw';
import useGrocery from '../../assets/illustrations/use-grocery.svg?raw';
import watchPage from '../../assets/illustrations/watch-page.svg?raw';
import '../../styles/landing.css';

export function LandingPage() {
  const { user } = useAuth();
  const startTo = user ? '/shelf' : '/signup';

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-margin" aria-hidden="true" />
        <p className="margin-note p1" aria-hidden="true">p. 01</p>
        <p className="margin-note p2" aria-hidden="true">think<br />big</p>
        <Illustration svg={marginStar} className="margin-star" />
        <Illustration svg={paperPlane} className="hero-plane" />

        <header className="nav">
          <Logo />
          <nav className="nav-links" aria-label="Main">
            <Link to={user ? '/notes/new' : '/login'}>Studio</Link>
            <Link to={user ? '/shelf' : '/login'}>Bookshelf</Link>
            <a href="#uses">Templates</a>
            {user ? null : <Link to="/login">Log in</Link>}
            <Link to={startTo} className="btn btn-primary">{user ? 'Open bookshelf' : 'Start writing'}</Link>
          </nav>
        </header>

        <div className="hero-copy rise">
          <h1 className="hero-title">
            Make room for{' '}
            <span className="hl-wrap">
              <span className="hl" aria-hidden="true" />
              <em>thought.</em>
            </span>
          </h1>
          <p className="hero-lede">
            A writing studio with real paper feel. Write on lined, dotted or grid pages and keep every note on a shelf
            that is only yours.
          </p>
          <div className="hero-actions">
            <Link to={startTo} className="btn btn-pop">Open your notebook</Link>
            <a href="#how" className="link">See it in motion</a>
          </div>
        </div>
        <Illustration svg={heroNotebooks} className="hero-art" />
      </section>

      <section id="uses" className="uses" aria-labelledby="uses-title">
        <div className="section">
          <div className="section-head">
            <h2 id="uses-title" className="section-title">One notebook,<br />every kind of <em>page.</em></h2>
            <p className="section-aside">what will you write first?</p>
          </div>
          <div className="uses-grid">
            <article className="use uses-main">
              <div className="use-page grid"><div className="tape yellow" aria-hidden="true" /><Illustration svg={useVacation} /></div>
              <div><h3>Plan your vacation</h3><p>Routes, bookings and a packing list on grid paper.</p></div>
            </article>
            <div className="uses-side">
              <article className="use">
                <div className="use-page"><div className="tape olive" aria-hidden="true" /><Illustration svg={useJournal} /></div>
                <div><h3>Daily journaling</h3><p>A lined page for each day, with room for how you feel.</p></div>
              </article>
              <article className="use">
                <div className="use-page dotted"><div className="tape wine" aria-hidden="true" /><Illustration svg={useGrocery} /></div>
                <div><h3>Grocery list</h3><p>Tick it off in the aisle, cross it out, done.</p></div>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="watch">
        <div className="section">
          <div className="section-head">
            <h2 className="section-title">Watch a page<br />come together.</h2>
            <p className="watch-lede">Choose your paper, write your thoughts, tick off what is done, and your note slips onto your shelf.</p>
          </div>
          <Illustration svg={watchPage} className="watch-stage" />
        </div>
      </section>

      <footer className="footer">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo onDark size={50} wordSize={30} />
            <p className="tag">Make room for thought.</p>
            <p className="about">A quiet writing studio for your notes, lists and ideas.</p>
          </div>
          <nav className="footer-col" aria-label="Product">
            <p className="eyebrow">Product</p>
            <Link to={user ? '/notes/new' : '/login'}>Writing studio</Link>
            <Link to={user ? '/shelf' : '/login'}>Bookshelf</Link>
            <a href="#uses">Templates</a>
            <a href="#how">Paper styles</a>
          </nav>
          <nav className="footer-col" aria-label="Account">
            <p className="eyebrow">Account</p>
            <Link to="/login">Log in</Link>
            <Link to="/signup">Sign up</Link>
            <Link to={user ? '/profile' : '/login'}>Profile</Link>
          </nav>
          <nav className="footer-col" aria-label="Support">
            <p className="eyebrow">Support</p>
            <a href="mailto:hello@margin.app">Contact</a>
            <a href="#uses">Help centre</a>
          </nav>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} margin. All rights reserved.</p>
          <p>Made with care in Karachi</p>
        </div>
      </footer>
    </div>
  );
}
