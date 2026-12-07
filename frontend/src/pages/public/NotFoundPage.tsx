import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

import { Button, Card } from "../../components/common";

export default function NotFoundPage() {
  return (
    <div className="notfound">
      <Card className="notfound__card">
        <p className="eyebrow">404</p>
        <h1>This page is not part of DILP yet.</h1>
        <p className="notfound__text">
          Check the address, or head back to the landing page.
        </p>
        <Link to="/">
          <Button icon={<Compass size={18} />}>Back to start</Button>
        </Link>
      </Card>
    </div>
  );
}
