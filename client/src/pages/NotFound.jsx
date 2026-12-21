import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <EmptyState title="Page not found" action={<Link to="/" className="btn-primary">Go to dashboard</Link>}>
      The page you're looking for doesn't exist.
    </EmptyState>
  );
}
