export default function RentalRequirementsPage() {
  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker">BEFORE YOU RENT</span>
          <h2>Rental Requirements and Policies</h2>
          <p>Review the documents, driver requirements, and rental rules that apply when renting a vehicle from JRIFGH.</p>
        </div>

        <div className="benefit-list">
          <article className="benefit">
            <h3>1. Driver eligibility</h3>
            <p>
              The main driver and any additional drivers must meet JRIFGH's
              minimum age and driving-experience requirements. The exact age
              limits and any additional conditions must be confirmed by JRIFGH
              and displayed before a customer makes a reservation.
            </p>
          </article>

          <article className="benefit">
            <h3>2. Required documents</h3>
            <p>
              Drivers must present a valid driving licence and the identity
              documents requested by JRIFGH. International visitors may need
              additional documentation depending on their licence and the
              applicable rules. Confirm the accepted documents with JRIFGH
              before pickup.
            </p>
          </article>

          <article className="benefit">
            <h3>3. Additional drivers</h3>
            <p>
              Only drivers approved and recorded on the rental agreement may
              drive the vehicle. Each additional driver must satisfy the
              applicable eligibility requirements and present the required
              documents.
            </p>
          </article>

          <article className="benefit">
            <h3>4. Payment and security deposit</h3>
            <p>
              Before a reservation is confirmed, JRIFGH must tell the customer
              whether a security deposit is required, the exact amount, how it
              will be collected, which payment methods are accepted, and when
              and how it will be released after the vehicle is returned. Any
              deduction must be explained and supported by the rental agreement
              and the vehicle return inspection. The amount and payment method
              must be confirmed in writing for each booking; this website does
              not set a deposit amount.
            </p>
          </article>

          <article className="benefit">
            <h3>5. Pickup and vehicle inspection</h3>
            <p>
              The customer must collect the vehicle at the agreed pickup
              location and time and provide the required documents. The
              customer and JRIFGH should check the vehicle's condition and
              record any existing damage, fuel level, and relevant details
              before departure.
            </p>
          </article>

          <article className="benefit">
            <h3>6. Use of the vehicle</h3>
            <p>
              The vehicle must be used responsibly and in accordance with
              applicable traffic laws and the rental agreement. Customers must
              not use it for unlawful purposes, racing, or any prohibited
              activity, and must not allow an unauthorised person to drive it.
            </p>
          </article>

          <article className="benefit">
            <h3>7. Mileage, fuel, and travel areas</h3>
            <p>
              The booking confirmation or rental agreement must state whether
              the rental includes unlimited or limited mileage, the included
              distance if limited, the charge for any excess distance, and
              how mileage is measured. It must also state the vehicle's fuel
              level at pickup and the required fuel level at return, together
              with any agreed refuelling charge or service fee. Customers
              should compare the recorded odometer and fuel level at pickup
              and return and keep the signed inspection record. No mileage
              allowance or fuel fee is created by this general policy; the
              actual terms must be disclosed before the customer agrees.
            </p>
          </article>

          <article className="benefit">
            <h3>8. Return, late returns, and extensions</h3>
            <p>
              The vehicle must be returned to the agreed location at the
              agreed date and time, subject to the return instructions in the
              rental agreement. Customers who need more time must contact
              JRIFGH in advance and receive approval. Additional charges, if
              any, must be disclosed in the rental terms.
            </p>
          </article>

          <article className="benefit">
            <h3>9. Accidents, damage, and breakdowns</h3>
            <p>
              Customers must promptly contact JRIFGH and the relevant
              authorities after an accident, theft, damage, or breakdown and
              follow the lawful instructions they receive. The rental offer
              must identify the insurance cover that actually applies, any
              excess or deductible payable by the customer, important
              exclusions, who is authorised to drive, and the steps for
              reporting an incident. Insurance coverage must never be assumed
              from this summary: customers should read the specific coverage
              and exclusions supplied for their vehicle and booking. Do not
              arrange repairs or admit liability on behalf of JRIFGH without
              authorisation, except where required for immediate safety or by
              law. The vehicle condition and pre-existing damage should be
              recorded at pickup and return.
            </p>
          </article>

          <article className="benefit">
            <h3>10. Cancellations and changes</h3>
            <p>
              Requests to change or cancel a reservation are handled under
              the JRIFGH Cancellation and Refund Policy and the terms shown
              when the reservation is made.
            </p>
          </article>
        </div>

        <p style={{ marginTop: "32px", color: "#66737b", fontSize: "13px", lineHeight: 1.8 }}>
          Important: This page explains the subjects customers must be told
          about; it does not invent a deposit amount, mileage allowance, fuel
          charge, insurance benefit, or excess. JRIFGH must complete each
          booking's actual commercial terms and ensure they match the signed
          rental agreement and applicable Moroccan law before publication.
        </p>
      </section>
    </main>
  );
}
