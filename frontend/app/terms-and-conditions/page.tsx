export default function TermsAndConditionsPage() {
  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker">PLEASE READ BEFORE RENTING</span>
          <h2>Terms and Conditions</h2>
          <p>Draft terms for JRIFGH Car Rental customers.</p>
        </div>

        <div className="benefit-list">
          <article className="benefit">
            <h3>1. Booking requests and confirmation</h3>
            <p>
              Submitting a request through this website does not by itself create
              a confirmed rental agreement or guarantee vehicle availability.
              JRIFGH will review the request and contact you to confirm availability,
              the agreed price, collection arrangements, and the rental conditions.
              A rental is confirmed only when JRIFGH has expressly confirmed it.
            </p>
          </article>

          <article className="benefit">
            <h3>2. Driver eligibility and documents</h3>
            <p>
              The person renting and any approved driver must meet the eligibility
              requirements communicated by JRIFGH and provide valid driving and
              identification documents before the vehicle is handed over. Minimum
              age, driving-experience, and document requirements must be confirmed
              with JRIFGH before booking.
            </p>
          </article>

          <article className="benefit">
            <h3>3. Rental period and vehicle collection</h3>
            <p>
              The agreed pickup and return dates, times, and locations will be
              stated in the confirmed rental agreement. Airport delivery and office
              collection are subject to prior agreement with JRIFGH. Customers
              should contact the team promptly if they expect to be late or need
              to request a change.
            </p>
          </article>

          <article className="benefit">
            <h3>4. Rental charges and payment</h3>
            <p>
              The rental price, any deposit or security amount, accepted payment
              methods, and any additional charges will be communicated and agreed
              before the rental is confirmed. Do not rely on placeholder prices or
              estimates displayed during website development.
            </p>
          </article>

          <article className="benefit">
            <h3>5. Customer responsibilities</h3>
            <p>
              The customer must use the vehicle responsibly, follow applicable
              traffic laws, take reasonable care of the vehicle, and ensure that
              only drivers approved under the rental agreement operate it. The
              customer must not use the vehicle for unlawful purposes or in a way
              prohibited by the rental agreement.
            </p>
          </article>

          <article className="benefit">
            <h3>6. Vehicle condition, damage, and incidents</h3>
            <p>
              The vehicle condition and any existing damage should be recorded at
              handover and return. The customer must notify JRIFGH promptly of an
              accident, damage, theft, warning light, or mechanical problem and
              follow the instructions provided by the team and relevant authorities.
              Responsibility for damage, insurance excess, and related costs must
              be set out in the confirmed rental agreement.
            </p>
          </article>

          <article className="benefit">
            <h3>7. Changes, extensions, and cancellations</h3>
            <p>
              Changes to a reservation, extensions, and cancellations must be
              requested directly with JRIFGH and are subject to availability and
              the cancellation and refund terms provided for the booking. Do not
              assume that a requested change has been accepted until the team
              confirms it.
            </p>
          </article>

          <article className="benefit">
            <h3>8. Website information</h3>
            <p>
              Vehicle details, availability, images, and prices on this website
              may be updated. The details confirmed directly by JRIFGH and recorded
              in the rental agreement will govern the specific rental.
            </p>
          </article>

          <article className="benefit">
            <h3>9. Questions and contact</h3>
            <p>
              If you have questions about these draft terms or a rental request,
              contact JRIFGH before making travel arrangements or collecting a
              vehicle.
            </p>
          </article>
        </div>

        <p style={{ marginTop: "32px", color: "#66737b", fontSize: "13px", lineHeight: 1.8 }}>
          Important: This is a preliminary website draft, not a finalized rental
          contract or legal advice. JRIFGH must review and complete these terms
          with its actual rental policies and obtain appropriate legal review
          under applicable Moroccan law before publishing them for customers.
        </p>
      </section>
    </main>
  );
}
