import { useState, useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  Search,
  ArrowRight,
  MapPin,
  Store,
  Bike,
  BellRing,
  BarChart3,
  ChevronDown,
  Check,
  Star,
  ShieldCheck,
  Ticket,
  Zap,
  Wallet,
  Smartphone,
  ClipboardList,
  Navigation,
  Lock,
} from "lucide-react";
import api from "../service/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import RestaurantCard from "../component/RestaurantCard.jsx";
import LiveDemo from "../component/LiveDemo.jsx";
import Reveal from "../component/Reveal.jsx";

const cuisines = [
  ["🥟", "Momo"], ["🍕", "Pizza"], ["🍔", "Burgers"], ["☕", "Coffee"], ["🍛", "Thakali"], ["🍢", "Sekuwa"],
  ["🍰", "Desserts"], ["🍝", "Pasta"], ["🍜", "Noodles"], ["🥗", "Salads"], ["🍗", "Grill"], ["🧋", "Drinks"],
];

const faqs = [
  { q: "How does live tracking work?", a: "When a rider accepts your order, their phone shares its GPS position. You see them move on the map, and the distance and ETA update as they get closer." },
  { q: "How do I pay?", a: "Choose cash on delivery or pay online at checkout. Coupon codes are applied before you confirm." },
  { q: "I own a restaurant. How do I join?", a: "Create a restaurant account, add your details and menu, and our team approves it so customers can find you. Orders then arrive on your dashboard in real time." },
  { q: "Can I become a delivery rider?", a: "Yes. Register as a rider, go online, accept deliveries that are ready for pickup, and earn for every completed order." },
  { q: "Where do you deliver?", a: "We're live in Itahari and growing. Pin your exact location at checkout so your rider finds you." },
];

const roles = {
  customer: {
    label: "Customers",
    icon: Smartphone,
    title: "Order in a few taps, track every step",
    points: ["Search restaurants, cafes and hotel kitchens", "Pin your exact door on the map", "Coupons, saved reorders and live order status"],
    cta: ["Start ordering", "/restaurants"],
  },
  restaurant: {
    label: "Restaurants",
    icon: Store,
    title: "A console built for busy kitchens",
    points: ["New orders ring in instantly", "Order board: new, cooking, ready, out", "Revenue chart and best sellers every day"],
    cta: ["List your restaurant", "/register?role=restaurant"],
  },
  rider: {
    label: "Riders",
    icon: Bike,
    title: "Deliver on your own schedule",
    points: ["Go online when you want to earn", "See pickup distance and payout before you accept", "One-tap navigation and live location sharing"],
    cta: ["Become a rider", "/register?role=rider"],
  },
};

const RolePreview = ({ role }) => {
  if (role === "customer")
    return (
      <div className="space-y-3 text-ink">
        <div className="bg-ink text-paper rounded-xl p-4 flex items-center gap-3">
          <span className="w-9 h-9 rounded-lg bg-chili flex items-center justify-center"><Bike size={16} /></span>
          <div className="flex-1"><p className="text-[11px] text-paper/50">Order from Foodshala</p><p className="text-sm">Your rider is on the way</p></div>
          <span className="text-mango text-xs">Track</span>
        </div>
        {[["Foodshala Restaurant", "Nepali · Japanese · Grill", "4.5"], ["Azure Cafe", "Coffee · Pasta · Pizza", "New"]].map(([n, c, r]) => (
          <div key={n} className="bg-paper rounded-xl p-3 flex gap-3 items-center">
            <span className="w-14 h-14 rounded-lg bg-gradient-to-br from-chili to-mango" />
            <div className="flex-1 min-w-0"><p className="text-sm font-medium text-ink truncate">{n}</p><p className="text-[11px] text-ink/50 truncate">{c}</p></div>
            <span className="text-xs bg-mango/20 px-2 py-0.5 rounded-md">★ {r}</span>
          </div>
        ))}
      </div>
    );
  if (role === "restaurant")
    return (
      <div className="grid grid-cols-3 gap-2.5 text-ink">
        {[["New", "bg-mango", ["Sita · Rs. 640"]], ["Cooking", "bg-basil", ["Ram · Rs. 420", "Asha · Rs. 880"]], ["Out", "bg-chili", ["Bikash · Rs. 350"]]].map(([t, c, cards]) => (
          <div key={t} className="bg-paper-dim/70 rounded-xl p-2">
            <p className="text-[11px] font-medium flex items-center gap-1.5 mb-2"><span className={`w-2 h-2 rounded-full ${c}`} />{t}</p>
            {cards.map((x) => (
              <div key={x} className="bg-paper rounded-lg p-2 mb-2 text-[11px] shadow-sm">{x}<div className="mt-1.5 h-4 rounded bg-ink/10" /></div>
            ))}
          </div>
        ))}
      </div>
    );
  return (
    <div className="bg-paper rounded-xl p-4 text-ink">
      <div className="flex justify-between"><p className="text-sm font-medium">Foodshala → Hospital Chowk</p><span className="text-xs bg-basil/15 text-basil px-2 py-0.5 rounded-full">Rs. 50</span></div>
      <div className="flex gap-3 mt-3 text-xs">
        <div className="flex flex-col items-center pt-1"><span className="w-2 h-2 rounded-full bg-mango" /><span className="w-px h-6 bg-ink/15" /><span className="w-2 h-2 rounded-full bg-basil" /></div>
        <div className="space-y-3"><p>0.8 km from you</p><p>2.1 km delivery trip</p></div>
      </div>
      <div className="mt-3 bg-chili text-paper text-center text-xs py-2 rounded-full">Accept delivery</div>
    </div>
  );
};

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [popular, setPopular] = useState([]);
  const [count, setCount] = useState(null);
  const [role, setRole] = useState("customer");
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api
      .get("/restaurants")
      .then((res) => {
        const list = res.data.restaurants || [];
        setCount(list.length);
        setPopular([...list].sort((a, b) => b.rating - a.rating).slice(0, 6));
      })
      .catch(() => {});
  }, []);

  // signed-in customers go straight to the ordering app
  if (user?.role === "customer") return <Navigate to="/restaurants" replace />;

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/restaurants?q=${encodeURIComponent(q.trim())}` : "/restaurants");
  };

  const R = roles[role];

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-x-clip mesh">
        <div className="max-w-6xl mx-auto px-4 pt-10 pb-24 lg:pt-16 grid lg:grid-cols-[1.1fr_0.9fr] gap-14 items-center">
          <div className="anim-fade-up min-w-0">
            <span className="inline-flex items-center gap-2 text-xs font-medium bg-paper/80 border border-ink/10 text-ink/70 pl-2 pr-3 py-1.5 rounded-full backdrop-blur">
              <span className="w-5 h-5 rounded-full bg-chili/15 text-chili flex items-center justify-center"><MapPin size={11} /></span>
              Now delivering in Itahari
            </span>
            <h1 className="font-display text-4xl sm:text-6xl xl:text-7xl leading-[1.05] text-ink mt-6 tracking-tight">
              Food you love,<br />tracked <span className="text-chili italic">to your door.</span>
            </h1>
            <p className="text-ink/65 text-lg mt-6 max-w-xl leading-relaxed">
              Order from local restaurants, cafes and hotel kitchens, then watch your rider on a live map with a real ETA, from the first order tap to your doorstep.
            </p>

            <form onSubmit={search} className="mt-8 flex items-center bg-white rounded-full shadow-xl shadow-ink/10 border border-ink/10 p-1.5 max-w-xl">
              <Search size={18} className="text-ink/40 ml-4" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Try momo, pizza, coffee..."
                className="flex-1 min-w-0 bg-transparent px-3 py-3 text-sm outline-none"
              />
              <button className="shrink-0 whitespace-nowrap bg-chili hover:bg-chili-dark text-paper text-sm font-medium px-5 sm:px-7 py-3 rounded-full transition-colors">
                Find food
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 mt-4 max-w-xl">
              <span className="text-xs text-ink/45 mr-1">Popular:</span>
              {["Momo", "Pizza", "Coffee", "Thakali"].map((c) => (
                <Link key={c} to={`/restaurants?cuisine=${c}`} className="text-xs bg-paper/80 border border-ink/10 hover:border-chili/50 px-3 py-1 rounded-full">
                  {c}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-8 text-sm text-ink/60">
              <span className="flex items-center gap-1.5"><Check size={15} className="text-basil" /> Live GPS tracking</span>
              <span className="flex items-center gap-1.5"><Check size={15} className="text-basil" /> Cash or online pay</span>
              <span className="flex items-center gap-1.5"><Check size={15} className="text-basil" /> Verified kitchens</span>
            </div>
          </div>

          <div className="anim-fade-up" style={{ animationDelay: "150ms" }}>
            <LiveDemo />
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <section className="border-y border-ink/10 bg-paper py-5 overflow-hidden marquee" aria-label="Cuisines">
        <div className="marquee-track flex gap-4">
          {[...cuisines, ...cuisines].map(([e, l], i) => (
            <Link key={i} to={`/restaurants?cuisine=${l}`} className="flex items-center gap-2 bg-paper-dim/70 hover:bg-paper-dim rounded-full pl-3 pr-5 py-2 text-sm text-ink/80 whitespace-nowrap">
              <span className="text-lg">{e}</span> {l}
            </Link>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="max-w-6xl mx-auto px-4 py-14">
        <Reveal className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            [count != null ? `${count}+` : "Local", "Places to order from"],
            ["Live", "GPS tracking on every order"],
            ["2 ways", "To pay: cash or online"],
            ["24/7", "Order status updates"],
          ].map(([n, l]) => (
            <div key={l} className="bg-paper border border-ink/10 rounded-2xl p-5 text-center">
              <p className="font-display text-3xl text-ink">{n}</p>
              <p className="text-xs text-ink/55 mt-1">{l}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* POPULAR */}
      {popular.length > 0 && (
        <section id="popular" className="bg-paper-dim/60 py-16 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4">
            <Reveal className="flex items-end justify-between">
              <div>
                <p className="text-chili text-sm font-medium">Popular near you</p>
                <h2 className="font-display text-3xl sm:text-4xl text-ink mt-1">Places people love</h2>
              </div>
              <Link to="/restaurants" className="hidden sm:flex items-center gap-1 text-sm text-ink/70 hover:text-ink">
                See all <ArrowRight size={14} />
              </Link>
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
              {popular.map((r, i) => (
                <Reveal key={r._id} delay={i * 70}>
                  <RestaurantCard restaurant={r} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section id="how" className="max-w-6xl mx-auto px-4 py-20 scroll-mt-16">
        <Reveal className="text-center max-w-xl mx-auto">
          <p className="text-chili text-sm font-medium">How it works</p>
          <h2 className="font-display text-3xl sm:text-4xl text-ink mt-1">From craving to doorstep in three steps</h2>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-6 mt-12 relative">
          <div className="hidden md:block absolute top-9 left-[16%] right-[16%] border-t-2 border-dashed border-ink/15" />
          {[
            [Search, "Pick your craving", "Browse places near you, add dishes to your cart, apply a coupon and pin your door."],
            [Store, "The kitchen cooks", "The restaurant accepts instantly and you see every status change as it happens."],
            [Bike, "Follow your rider", "A nearby rider picks it up. Watch the live map and ETA until it arrives."],
          ].map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 100} className="relative text-center">
              <span className="relative z-10 w-[4.5rem] h-[4.5rem] rounded-2xl bg-ink text-mango inline-flex items-center justify-center shadow-xl shadow-ink/20">
                <Icon size={28} />
              </span>
              <p className="font-display text-xl text-ink mt-5">{t}</p>
              <p className="text-ink/60 text-sm mt-2 leading-relaxed max-w-xs mx-auto">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ONE PLATFORM, THREE EXPERIENCES */}
      <section className="bg-ink text-paper py-20 relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-chili/20 blur-3xl" />
        <div className="max-w-6xl mx-auto px-4 relative">
          <Reveal className="text-center max-w-2xl mx-auto">
            <p className="text-mango text-sm font-medium">One platform</p>
            <h2 className="font-display text-3xl sm:text-4xl mt-1">Built for everyone in the delivery chain</h2>
          </Reveal>

          <div className="flex justify-center gap-2 mt-8">
            {Object.entries(roles).map(([k, v]) => {
              const Icon = v.icon;
              return (
                <button
                  key={k}
                  onClick={() => setRole(k)}
                  className={`flex items-center gap-2 text-sm px-4 sm:px-5 py-2.5 rounded-full transition-colors ${
                    role === k ? "bg-paper text-ink" : "bg-paper/10 text-paper/70 hover:bg-paper/15"
                  }`}
                >
                  <Icon size={15} /> {v.label}
                </button>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-2 gap-10 items-center mt-12">
            <div key={role} className="anim-fade-up">
              <h3 className="font-display text-3xl">{R.title}</h3>
              <ul className="mt-6 space-y-3.5">
                {R.points.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-paper/80">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-basil/30 text-mango flex items-center justify-center shrink-0"><Check size={12} /></span>
                    {p}
                  </li>
                ))}
              </ul>
              <Link to={R.cta[1]} className="inline-flex items-center gap-2 mt-8 bg-chili hover:bg-chili-dark text-paper text-sm px-6 py-3 rounded-full">
                {R.cta[0]} <ArrowRight size={15} />
              </Link>
            </div>
            <div key={`p-${role}`} className="anim-fade-up bg-paper/10 border border-paper/10 rounded-3xl p-5 backdrop-blur">
              <RolePreview role={role} />
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <Reveal className="text-center max-w-xl mx-auto">
          <p className="text-chili text-sm font-medium">Everything included</p>
          <h2 className="font-display text-3xl sm:text-4xl text-ink mt-1">Small details that make delivery feel effortless</h2>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-5 mt-12">
          <Reveal className="md:col-span-2 bg-gradient-to-br from-chili to-mango text-paper rounded-3xl p-8 flex flex-col justify-between min-h-56">
            <Navigation size={28} />
            <div>
              <p className="font-display text-2xl">Real-time GPS and honest ETAs</p>
              <p className="text-paper/85 text-sm mt-2 max-w-md">Distance and arrival time are calculated from your rider's actual position, not a guess, and refresh every couple of seconds.</p>
            </div>
          </Reveal>
          {[
            [Ticket, "Coupons and offers", "Apply a code at checkout and see your savings before you pay."],
            [BellRing, "Instant notifications", "Every status change reaches you and the restaurant live."],
            [ShieldCheck, "Verified kitchens", "Restaurants are reviewed before they appear."],
            [Star, "Ratings that matter", "Rate each delivered order to keep quality high."],
            [BarChart3, "Insights for owners", "Daily revenue, order counts and best sellers."],
            [Wallet, "Flexible payment", "Cash on delivery or online, your choice."],
            [Lock, "Secure by design", "Hashed passwords, token sign-in and rate limiting protect every account."],
          ].map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 60} className="bg-paper border border-ink/10 rounded-3xl p-6 hover:shadow-xl hover:shadow-ink/5 hover:-translate-y-0.5 transition-all">
              <span className="w-11 h-11 rounded-xl bg-chili/10 text-chili flex items-center justify-center"><Icon size={20} /></span>
              <p className="font-medium text-ink mt-4">{t}</p>
              <p className="text-ink/60 text-sm mt-1.5 leading-relaxed">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* PARTNERS / RIDERS */}
      <section id="partners" className="max-w-6xl mx-auto px-4 pb-6 scroll-mt-16">
        <Reveal className="grid md:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-paper-dim/70 p-8 border border-ink/10">
            <span className="w-11 h-11 rounded-xl bg-ink text-mango flex items-center justify-center"><Store size={20} /></span>
            <p className="font-display text-2xl text-ink mt-5">Own a restaurant or cafe?</p>
            <p className="text-ink/60 text-sm mt-2">Get orders, a live order board and daily insights. No hardware needed.</p>
            <Link to="/register?role=restaurant" className="inline-flex items-center gap-2 mt-6 bg-ink hover:bg-ink-soft text-paper text-sm px-6 py-3 rounded-full">
              List your restaurant <ArrowRight size={15} />
            </Link>
          </div>
          <div id="riders" className="rounded-3xl bg-gradient-to-br from-chili to-mango text-paper p-8 scroll-mt-20">
            <span className="w-11 h-11 rounded-xl bg-paper/20 flex items-center justify-center"><Zap size={20} /></span>
            <p className="font-display text-2xl mt-5">Ride with QuickBite</p>
            <p className="text-paper/85 text-sm mt-2">Go online when you like, see the payout before you accept, and track your earnings.</p>
            <Link to="/register?role=rider" className="inline-flex items-center gap-2 mt-6 bg-paper text-ink text-sm font-medium px-6 py-3 rounded-full">
              Become a rider <ArrowRight size={15} />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-4 py-20 scroll-mt-16">
        <Reveal>
          <h2 className="font-display text-3xl sm:text-4xl text-ink text-center">Questions, answered</h2>
        </Reveal>
        <div className="mt-10 divide-y divide-ink/10 border-y">
          {faqs.map((f, i) => (
            <div key={f.q}>
              <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="w-full flex items-center justify-between text-left py-5 gap-4">
                <span className="font-medium text-ink">{f.q}</span>
                <ChevronDown size={18} className={`text-ink/40 shrink-0 transition-transform ${openFaq === i ? "rotate-180" : ""}`} />
              </button>
              {openFaq === i && <p className="text-ink/60 text-sm pb-5 -mt-1 leading-relaxed">{f.a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-4 pb-20">
        <Reveal className="max-w-6xl mx-auto rounded-3xl bg-ink text-paper text-center px-6 py-16 relative overflow-hidden">
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-chili/25 blur-3xl" />
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-mango/20 blur-3xl" />
          <div className="relative">
            <ClipboardList className="mx-auto text-mango" size={30} />
            <h2 className="font-display text-3xl sm:text-5xl mt-4">Your next meal is a few taps away</h2>
            <p className="text-paper/60 mt-3 max-w-md mx-auto">Create a free account and place your first order in under a minute.</p>
            <div className="flex flex-wrap justify-center gap-3 mt-8">
              <Link to="/restaurants" className="bg-chili hover:bg-chili-dark text-paper px-8 py-3.5 rounded-full text-sm font-medium">Browse restaurants</Link>
              {!user && <Link to="/register" className="border border-paper/25 hover:border-paper/50 px-8 py-3.5 rounded-full text-sm">Create free account</Link>}
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};

export default Home;