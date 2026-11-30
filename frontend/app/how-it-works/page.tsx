export default function HowItWorksPage() {
  const steps = [
    {
      number: "01",
      title: "Choose your locations",
      description: "Select where you would like to pick up and return your vehicle. You can choose airport delivery or collection from our office.",
    },
    {
      number: "02",
      title: "Choose your dates",
      description: "Enter your pick-up and return dates and times so we can check the rental period you need.",
    },
    {
      number: "03",
      title: "Choose your vehicle",
      description: "Explore our fleet and select the vehicle that best fits your trip, passengers and luggage.",
    },
    {
      number: "04",
      title: "Send your booking request",
      description: "Provide your contact details and review your request. Our team will follow up to confirm the arrangements.",
    },
  ];

  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker">A SIMPLE WAY TO GET ON THE ROAD</span>
          <h2>How It Works</h2>
          <p>Four simple steps to arrange your car rental with JRIFGH and start exploring Morocco.</p>
        </div>

        <div className="why-layout">
          <div>
            <span className="kicker">YOUR JOURNEY STARTS HERE</span>
            <h2>From choosing a car to planning your trip.</h2>
            <p>
              Tell us where and when you need a vehicle, choose the car that suits
              your journey, and send us your request. You can arrange collection
              at our office or request airport delivery.
            </p>
            <div className="hero-actions">
              <a className="primary-btn" href="/#booking">Start Your Booking</a>
              <a className="outline-btn" href="/#fleet">Explore Our Fleet</a>
            </div>
          </div>

          <div className="benefit-list">
            {steps.map((step) => (
              <article className="benefit" key={step.number}>
                <span>{step.number}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="discover">
        <div>
          <span className="kicker light">READY TO EXPLORE?</span>
          <h2>Discover Morocco.<br /><em>Make it yours.</em></h2>
          <p>Choose your vehicle and let us help you plan the road ahead.</p>
          <a className="white-btn" href="/#booking">Start Your Journey <span>→</span></a>
        </div>
      </section>
    </main>
  );
}
