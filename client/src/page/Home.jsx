import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  CreditCard,
  MapPin,
  UtensilsCrossed,
  Bike,
} from "lucide-react";

const perks = [
  { icon: Clock, title: "Fast delivery", desc: "Average delivery under 30 minutes" },
  { icon: ShieldCheck, title: "Verified kitchens", desc: "Every restaurant is reviewed before listing" },
  { icon: CreditCard, title: "Flexible payment", desc: "Pay by cash or online at checkout" },
  { icon: MapPin, title: "Live tracking", desc: "Watch your rider on the map in real time" },
];

const Home = () => {
  return (
    <div>
      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 pt-16 pb-14 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl leading-tight text-ink">
            Your city's best kitchens, delivered hot.
          </h1>
          <p className="text-ink/60 mt-4 text-base">
            Order from local restaurants and track your food from the kitchen to your door, live.
          </p>
          <div className="flex gap-3 mt-7">
            <Link
              to="/register"
              className="flex items-center gap-2 bg-chili hover:bg-chili-dark text-paper font-medium px-6 py-3 rounded-md transition-colors"
            >
              Get started
              <ArrowRight size={16} />
            </Link>
            <Link
             to="/restaurants"
             className="flex items-center px-6 py-3 rounded-md border border-ink/15 text-ink/70 hover:border-ink/30 transition-colors"
            >
              Browse restaurants
            </Link>
            <Link
              to="/login"
              className="flex items-center px-6 py-3 rounded-md border border-ink/15 text-ink/70 hover:border-ink/30 transition-colors"
            >
              I have an account
            </Link>
          </div>
        </div>

        <div className="relative rounded-lg overflow-hidden bg-linear-to-br from-chili to-mango h-72 flex items-center justify-center">
          <UtensilsCrossed size={48} className="text-paper/30 absolute top-6 left-6" />
          <Bike size={48} className="text-paper/30 absolute bottom-6 right-6" />
          <p className="font-display text-2xl text-paper text-center px-8">
            Browse restaurants near you 
          </p>
        </div>
      </section>

      {/* Perks */}
      <section className="bg-paper py-14">
        <div className="max-w-5xl mx-auto px-4 grid sm:grid-cols-2 md:grid-cols-4 gap-6">
          {perks.map(({ icon: Icon, title, desc }) => (
            <div key={title}>
              <Icon className="text-chili" size={22} />
              <p className="font-medium text-ink mt-3">{title}</p>
              <p className="text-ink/60 text-sm mt-1">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-4 py-14 text-center">
        <p className="font-display text-3xl text-ink">Ready to order?</p>
        <p className="text-ink/60 mt-2">Create an account and you'll be ready as soon as restaurants go live.</p>
        <Link
          to="/register"
          className="inline-flex items-center gap-2 bg-chili hover:bg-chili-dark text-paper font-medium px-6 py-3 rounded-md transition-colors mt-6"
        >
          Sign up free
          <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
};

export default Home;