/** Pure seat accounting. Runs inside the seatDecision transaction; no Firestore here. */
export class SeatError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
    }
}
/**
 * Accept takes seats, release gives them back, decline changes nothing on the listing.
 * Apartments are a single unit: 0 seats means rented, so occupancy follows the seat count.
 */
export function applySeatDecision(req, listing, decision) {
    if (listing.status !== 'approved' && decision === 'accepted')
        throw new SeatError('failed-precondition', 'Only approved listings can accept seat requests.');
    if (decision === 'declined') {
        if (req.status !== 'pending')
            throw new SeatError('failed-precondition', 'Only pending requests can be declined.');
        return { status: 'declined', listing: null };
    }
    if (decision === 'accepted') {
        if (req.status !== 'pending')
            throw new SeatError('failed-precondition', 'Only pending requests can be accepted.');
        if (listing.seats < req.seats)
            throw new SeatError('failed-precondition', 'Not enough seats are left.');
        return withSeats('accepted', listing, listing.seats - req.seats);
    }
    if (req.status !== 'accepted')
        throw new SeatError('failed-precondition', 'Only accepted requests can be released.');
    return withSeats('released', listing, Math.min(listing.capacity, listing.seats + req.seats));
}
function withSeats(status, listing, seats) {
    let occupancyStatus = listing.occupancyStatus;
    if (listing.rentalKind === 'apartment') {
        if (seats === 0 && occupancyStatus === 'available')
            occupancyStatus = 'rented';
        if (seats > 0 &&
            (occupancyStatus === 'rented' || occupancyStatus === 'unavailable'))
            occupancyStatus = 'available';
    }
    return { status, listing: { seats, occupancyStatus } };
}
