const questions = [
  {
    question: "How do I request a car rental?",
    answer: "Choose your preferred vehicle, pickup and return locations, and rental dates on our Booking page. Submit your details through Checkout. Sending a request does not itself confirm a reservation; our team will follow up with you.",
  },
  {
    question: "Can I collect the car at the airport?",
    answer: "Airport delivery can be arranged by request. Select the airport as your pickup location when submitting your booking request, and our team will confirm the arrangements with you.",
  },
  {
    question: "Can I collect the car from the JRIFGH office?",
    answer: "Yes. You can choose JRIFGH office collection as your pickup location when making a booking request.",
  },
  {
    question: "What documents do I need to rent a car?",
    answer: "Required documents and driver eligibility can depend on your circumstances and the rental. Please contact JRIFGH before your trip so the team can confirm what you need to provide.",
  },
  {
    question: "How can I find out the rental price?",
    answer: "Rental rates depend on the vehicle and rental dates. Contact our team with your dates and preferred vehicle for a quote.",
  },
  {
    question: "When is my reservation confirmed?",
    answer: "Submitting an online request does not guarantee a reservation. Your booking is confirmed only after JRIFGH has reviewed the request and contacted you with confirmation.",
  },
  {
    question: "Can I change or cancel my reservation?",
    answer: "Please contact JRIFGH as soon as possible if you need to change or cancel a request. The applicable conditions will be provided by the team when your reservation is confirmed.",
  },
  {
    question: "What should I do if I need help during my rental?",
    answer: "Contact JRIFGH directly using the contact details provided with your confirmed rental documents. The team can advise you on the next steps.",
  },
];

export default function FAQPage() {
  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker">HERE TO HELP</span>
          <h2>Frequently Asked Questions</h2>
          <p>Helpful information about requesting a rental with JRIFGH Car Rental.</p>
        </div>

        <div className="benefit-list">
          {questions.map((item, index) => (
            <details className="benefit" key={item.question}>
              <summary style={{ cursor: "pointer", fontWeight: 700, color: "#123b46" }}>
                {item.question}
              </summary>
              <p style={{ margin: "12px 0 0", color: "#66737b", lineHeight: 1.8 }}>
                {item.answer}
              </p>
            </details>
          ))}
        </div>

        <div style={{ textAlign: "center", marginTop: "48px" }}>
          <h3>Still have a question?</h3>
          <p>Contact our team and we'll be happy to help.</p>
          <a className="primary-btn" href="/#contact">Contact JRIFGH</a>
        </div>
      </section>
    </main>
  );
}
