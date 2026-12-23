export type FormatId =
  | 'straight-fight' | 'light-bag' | 'old-faithful' | 'big-stick-ban' | 'pin-hunter' | 'last-fifty'
  | 'call-it' | 'best-of-two' | 'duel' | 'heist' | 'allies' | 'bidding-war'
  | 'long-and-legal' | 'second-opinion' | 'first-aboard' | 'putt-audit' | 'progress-report'
  | 'extra-business' | 'three-motions' | 'shortlist' | 'single-use' | 'early-credit'
  | 'get-on-with-it' | 'clean-sheet' | 'putter-country' | 'wedge-embargo' | 'joint-custody'
  | 'merger' | 'heavy-crown' | 'strict-silence' | 'pin-high' | 'straight-bat'
  | 'the-standard' | 'terms-of-duty' | 'long-distance' | 'time-called';

/** How a hole's outcome is entered on the scorecard. */
export type EntryKind = 'strokes' | 'exact' | 'nearest' | 'allies' | 'bid';

export interface FormatCard {
  id: FormatId;
  name: string;
  pars: readonly number[];
  points: number;
  entry: EntryKind;
  /** False when handicap shots don't apply. */
  shots: boolean;
  /** False when a player's full score for the hole isn't what is being compared. */
  fullScore: boolean;
  rule: string;
  /** Wording for three or four players, where it has to differ. */
  groupRule?: string;
  joke: string;
  /** For 'nearest' and 'bid' entries: what to ask on the scorecard, when it isn't who was nearest or who bid. */
  prompt?: string;
  /** For 'nearest' entries: the button for nobody winning. */
  neither?: string;
}

const ANY = [3, 4, 5];

export const FORMATS: readonly FormatCard[] = [
  { id: 'straight-fight', name: 'Straight Fight', pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Lowest net score wins. No tricks.', joke: 'The Committee apologises for the lack of interference.' },
  { id: 'light-bag', name: 'Light Bag', pars: [4, 5], points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Three clubs and a putter are permitted.', joke: 'The rest stay in the bag, however much you plead.' },
  { id: 'old-faithful', name: 'Old Faithful', pars: [5], points: 3, entry: 'strokes', shots: true, fullScore: true,
    rule: 'One club and a putter each.', joke: 'Choose wisely. No exchanges.' },
  { id: 'big-stick-ban', name: 'Big Stick Ban', pars: [4, 5], points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Drivers are prohibited on this hole.', joke: 'The greenkeeper has seen enough.' },
  { id: 'pin-hunter', name: 'Pin Hunter', pars: [3], points: 2, entry: 'nearest', shots: false, fullScore: false,
    rule: 'Nearest the pin from the tee wins, on or off the green.', joke: 'Pacing it out in small steps will be noticed.' },
  { id: 'last-fifty', name: 'Last Fifty', pars: ANY, points: 2, entry: 'strokes', shots: false, fullScore: false,
    rule: 'Count only shots from inside 50 yards. No handicap shots.', joke: 'What happened before is between you and the trees.' },
  { id: 'call-it', name: 'Call It', pars: ANY, points: 2, entry: 'exact', shots: true, fullScore: true,
    rule: 'Announce your net score before teeing off. Everyone who gets it exactly right scores.', joke: 'Optimism is not a defence.' },
  { id: 'best-of-two', name: 'Best of Two', pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Hit two tee shots. Play the better one.', joke: 'The other never happened.' },
  { id: 'duel', name: 'Duel', pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Win by two or more net shots for an extra point.', groupRule: "Lowest net score wins. Beat everyone by two or more shots for an extra point.", joke: 'Seconds may hold the flag.' },
  { id: 'heist', name: 'The Heist', pars: ANY, points: 1, entry: 'strokes', shots: true, fullScore: true,
    rule: 'The winner scores a point and takes one from their rival.', groupRule: "The winner scores a point. Everyone else loses one.", joke: 'The Committee saw nothing.' },
  { id: 'allies', name: 'Unlikely Allies', pars: ANY, points: 0, entry: 'allies', shots: false, fullScore: false,
    rule: 'Share one ball and take alternate shots. Bogey or better and you each draw a slip.', groupRule: "Share one ball between you and take turns to hit it. Bogey or better and you each draw a slip.", joke: 'Blame shall be divided equally.' },
  { id: 'bidding-war', name: 'Bidding War', pars: ANY, points: 3, entry: 'bid', shots: true, fullScore: true,
    rule: 'Take turns bidding the net score you will make, going lower until someone passes. The last bidder must make it.', groupRule: "Bid the net score you'll make, lower each time. The last bidder must make it, or everyone else scores a point.", joke: 'Pride is not refundable.' },
  { id: 'long-and-legal', name: "Long and Legal", pars: [4, 5], points: 2, entry: 'nearest', shots: false, fullScore: false, prompt: "Longest", neither: "Neither",
    rule: "Longest tee shot to finish on the fairway wins. If neither finds it, the points carry over.", groupRule: "Longest tee shot to finish on the fairway wins. If nobody finds it, the points carry over.", joke: "Distance in the wrong direction is not distance." },
  { id: 'second-opinion', name: "Second Opinion", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: "Hit two tee shots each. Your rival picks which one you play.", groupRule: "Hit two tee shots each. The next player on the card picks which one you play.", joke: "They will consider only your best interests." },
  { id: 'first-aboard', name: "First Aboard", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: false,
    rule: "Count only shots taken to reach the green, penalties included, less any handicap shots. Fewest wins. Holing out counts.", joke: "Putting is a separate department." },
  { id: 'putt-audit', name: "The Putt Audit", pars: ANY, points: 1, entry: 'strokes', shots: false, fullScore: false,
    rule: "Fewest putts wins. Only putts from on the green count. A chip-in counts as one putt.", joke: "Every one of them has been noted." },
  { id: 'progress-report', name: "Progress Report", pars: [4, 5], points: 2, entry: 'nearest', shots: false, fullScore: false,
    rule: "Nearest the hole wins after two shots on a par 4, or three on a par 5. Penalties count as shots.", joke: "Early promise will be recorded. So will the other thing." },
  { id: 'extra-business', name: "Extra Time", pars: ANY, points: 1, entry: 'nearest', shots: false, fullScore: false,
    rule: "Once both have holed out, each hits one putt from the same spot on the fringe. Nearest the hole wins.", groupRule: "Once everyone has holed out, each hits one putt from the same spot on the fringe. Nearest the hole wins.", joke: "Then kindly vacate the green." },
  { id: 'three-motions', name: "Three Motions", pars: ANY, points: 2, entry: 'nearest', shots: false, fullScore: false, prompt: "Winner",
    rule: "Win two of three: first on the green, nearest once both are on, first to hole out. Furthest from the hole always plays first.", groupRule: "Win two of three: first on the green, nearest once all are on, first to hole out. If nobody does, points carry over.", joke: "All in favour, say nothing and putt." },
  { id: 'shortlist', name: "The Shortlist", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: "Offer your rival three of your clubs. They choose which one you tee off with. Lowest net score wins.", groupRule: "Offer the next player on the card three of your clubs. They choose which you tee off with. Lowest net score wins.", joke: "The interview process is a formality." },
  { id: 'single-use', name: "Single Use", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: "No club may be used twice on this hole. The putter is exempt. Lowest net score wins.", joke: "That 5-iron has waited years for this." },
  { id: 'early-credit', name: "Early Credit", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: "Whoever is nearer the hole after the tee shots takes one shot off their score. Lowest net score wins.", groupRule: "Whoever is nearest the hole after the tee shots takes one shot off their score. Lowest net score wins.", joke: "The Committee rewards a good first impression." },
  { id: 'get-on-with-it', name: "Get On With It", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: "No practice swings or practice putts. Each one adds a shot to your score. Lowest net score wins.", joke: "The group behind has written to thank us." },
  { id: 'clean-sheet', name: "Clean Sheet", pars: ANY, points: 2, entry: 'exact', shots: false, fullScore: false,
    rule: "Avoid bunkers, penalty shots and three-putts for the whole hole and you score. Both players can.", groupRule: "Avoid bunkers, penalty shots and three-putts for the whole hole and you score. Everyone can.", joke: "Nobody asked how many shots it took." },
  { id: 'putter-country', name: "Putter Country", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: "Within ten paces of the green, only the putter may be used. Bunkers are exempt. Lowest net score wins.", joke: "Your chipping has been discussed at length." },
  { id: 'wedge-embargo', name: "Wedge Embargo", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: "Nothing more lofted than a 9-iron may be used. Bunkers are exempt. Lowest net score wins.", joke: "Keep it low. Keep it civil." },
  { id: 'joint-custody', name: "Joint Custody", pars: ANY, points: 0, entry: 'allies', shots: false, fullScore: false,
    rule: "Both tee off. Pick one ball and take alternate shots, other player first. Bogey or better and you each draw a slip.", groupRule: "All tee off. Pick one ball and take turns to hit it from there. Bogey or better and you each draw a slip.", joke: "The abandoned ball gets every other weekend." },
  { id: 'merger', name: "The Merger", pars: ANY, points: 0, entry: 'allies', shots: false, fullScore: false,
    rule: "Both play every shot from wherever the better ball lies. Bogey or better and you each draw a slip.", groupRule: "Everyone plays every shot from wherever the best ball lies. Bogey or better and you each draw a slip.", joke: "Two swings. Between them, possibly one good one." },
  { id: 'heavy-crown', name: "Heavy Crown", pars: ANY, points: 2, entry: 'bid', shots: true, fullScore: true, prompt: "Leader",
    rule: "The player ahead must make net bogey or better, or their rival wins. If level, the lower handicap is on the spot.", groupRule: "The player ahead must make net bogey or better, or everyone else scores a point. If level, lowest handicap goes.", joke: "Leadership has its paperwork." },
  { id: 'strict-silence', name: "Strict Silence", pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: "After the first tee shot, the first to speak adds one shot to their score. Fore, and anything a card requires, are exempt.", joke: "Sighing is under review." },
  { id: 'pin-high', name: "Pin High", pars: [3], points: 2, entry: 'nearest', shots: false, fullScore: false, prompt: "Closest",
    rule: "Tee shot nearest to level with the flag wins, however far left or right. Short and long count the same.", joke: "The car park is technically eligible." },
  { id: 'straight-bat', name: "Straight Bat", pars: [4, 5], points: 2, entry: 'nearest', shots: false, fullScore: false, prompt: "Middle",
    rule: "Tee shot nearest the middle of the fairway wins, whatever its length. It must finish on the fairway.", joke: "Dull golf, warmly encouraged." },
  { id: 'the-standard', name: "The Standard", pars: ANY, points: 3, entry: 'nearest', shots: true, fullScore: true, prompt: "Winner", neither: "Nobody",
    rule: "Lowest net score wins, but only if it is net par or better. Otherwise the points carry over.", joke: "Winning badly is no longer accepted." },
  { id: 'terms-of-duty', name: "Terms of Duty", pars: [4, 5], points: 2, entry: 'exact', shots: true, fullScore: false,
    rule: "Your rival sets your task: hit the fairway, take two putts or fewer, or make net par. Do it and you score.", groupRule: "The next player on the card sets your task: hit the fairway, two putts or fewer, or net par. Do it and you score.", joke: "Complaints about your task may be filed in the pond." },
  { id: 'long-distance', name: "Long Distance", pars: ANY, points: 2, entry: 'nearest', shots: false, fullScore: false, prompt: "Longest",
    rule: "Longest putt holed wins. It must be longer than the flagstick, and no putts are given. If neither is, points carry over.", groupRule: "Longest putt holed wins. It must be longer than the flagstick, and no putts are given. If none is, points carry over.", joke: "Leaving it short on purpose will be suspected." },
  { id: 'time-called', name: "Time Called", pars: ANY, points: 2, entry: 'nearest', shots: true, fullScore: false,
    rule: "Play par plus your handicap shots, then stop. Nearest the hole wins. If both have holed out, lowest net score wins.", groupRule: "Play par plus your handicap shots, then stop. Nearest the hole wins. If several have holed out, lowest net score wins.", joke: "Last orders were announced on the tee." },
];

export type PersonalId =
  | 'do-over' | 'nudge' | 'out-of-jail' | 'beach-pass' | 'forgiven' | 'good-enough' | 'head-start' | 'safety-net'
  | 'double-down' | 'copycat' | 'club-thief' | 'again-please' | 'not-so-fast' | 'blind-swap'
  | 'two-putt-deal' | 'rehearsal' | 'presumed-found' | 'good-conduct' | 'sand-allowance'
  | 'close-shave' | 'casting-vote' | 'runner-up' | 'fast-track' | 'ferry-ticket'
  | 'bold-claim' | 'club-loan' | 'shared-lift' | 'backstop' | 'better-angle'
  | 'half-measures' | 'private-road' | 'fresh-paper' | 'side-door' | 'big-finish'
  | 'function-tax' | 'wrong-tool' | 'site-survey' | 'other-side' | 'wrong-number'
  | 'sand-levy' | 'office-closed' | 'short-notice' | 'further-back' | 'off-the-carpet'
  | 'proof-required' | 'no-confidence' | 'thank-you-note' | 'feet-together';

/** before: only before teeing off. during: only once play has started. any: either. */
export type Timing = 'before' | 'during' | 'any';

export interface PersonalCard {
  id: PersonalId;
  name: string;
  number: number;
  type: 'permit' | 'complaint';
  timing: Timing;
  rule: string;
  when: string;
  /** Wording for three or four players, where it has to differ. */
  groupRule?: string;
  groupWhen?: string;
}

export const PERSONALS: readonly PersonalCard[] = [
  { id: 'do-over', name: 'Do-Over', number: 13, type: 'permit', timing: 'during',
    rule: 'The last shot is struck from the record. Play it again. Putts are exempt.', when: 'Valid straight after your shot.' },
  { id: 'nudge', name: 'Nudge', number: 14, type: 'permit', timing: 'during',
    rule: 'The bearer may move their ball one club length, no nearer the hole.', when: 'Valid at any time in play.' },
  { id: 'out-of-jail', name: 'Out of Jail', number: 15, type: 'permit', timing: 'during',
    rule: 'The bearer is released from the trees. Drop on the nearest fairway, no nearer the hole, no penalty.', when: 'Valid in the trees.' },
  { id: 'beach-pass', name: 'Beach Pass', number: 16, type: 'permit', timing: 'during',
    rule: 'The bearer may leave a bunker by the back door. Drop behind it, no penalty.', when: 'Valid in a bunker.' },
  { id: 'forgiven', name: 'Forgiven', number: 17, type: 'permit', timing: 'during',
    rule: 'One penalty stroke is struck from the record. Leave it off your score.', when: 'Valid after a penalty.' },
  { id: 'good-enough', name: 'Good Enough', number: 18, type: 'permit', timing: 'during',
    rule: "Any putt within a flagstick's length counts as holed in one putt.", when: 'Valid on the green.' },
  { id: 'head-start', name: 'Head Start', number: 19, type: 'permit', timing: 'before',
    rule: 'The bearer may play this hole from the forward tee.', when: 'Hand in before teeing off.' },
  { id: 'safety-net', name: 'Safety Net', number: 20, type: 'permit', timing: 'before',
    rule: 'Your score on this hole cannot be worse than net bogey.', when: 'Hand in before teeing off.' },
  { id: 'double-down', name: 'Double Down', number: 21, type: 'permit', timing: 'before',
    rule: "Double what you earn from this hole. Score nothing and you lose a point.", when: 'Hand in before teeing off.' },
  { id: 'copycat', name: 'Copycat', number: 25, type: 'permit', timing: 'any',
    rule: 'Use the last slip anyone handed in, as if it were yours.', when: 'Valid when that slip would be.' },
  { id: 'club-thief', name: 'Club Thief', number: 22, type: 'complaint', timing: 'before',
    rule: "One of your rival's clubs is confiscated for this hole. The putter may not be seized.", when: 'Hand in before teeing off.' },
  { id: 'again-please', name: 'Again, Please', number: 23, type: 'complaint', timing: 'during',
    rule: 'That shot was far too good. Your rival shall play it again. Putts are exempt.', when: 'Hand in straight after their shot.' },
  { id: 'not-so-fast', name: 'Not So Fast', number: 24, type: 'complaint', timing: 'any',
    rule: 'The slip your rival has just handed in is overruled.', groupRule: "The last slip a rival handed in is overruled.", when: 'Hand in at once.' },
  { id: 'blind-swap', name: 'Blind Swap', number: 26, type: 'complaint', timing: 'any',
    rule: 'Give up one of your slips and take one of theirs, sight unseen.', when: 'Valid at any time.' },
  { id: 'two-putt-deal', name: "Two-Putt Deal", number: 27, type: 'permit', timing: 'during',
    rule: "Count two putts and pick up, wherever your ball is on the green.", when: "Valid on the green, before your first putt." },
  { id: 'rehearsal', name: "Rehearsal", number: 28, type: 'permit', timing: 'during',
    rule: "Hit one practice putt from your spot first. It does not count, even if it goes in.", when: "Valid on the green, before any putt." },
  { id: 'presumed-found', name: "Presumed Found", number: 29, type: 'permit', timing: 'during',
    rule: "Your lost ball is presumed found. Drop where it vanished, no nearer the hole, and add one penalty shot only.", when: "Valid when your ball is lost." },
  { id: 'good-conduct', name: "Good Conduct", number: 30, type: 'permit', timing: 'before',
    rule: "If your tee shot finishes on the fairway, or on the green at a par 3, take one shot off your score.", when: "Hand in before teeing off." },
  { id: 'sand-allowance', name: "Sand Allowance", number: 31, type: 'permit', timing: 'during',
    rule: "Get out of this bunker with your next shot and take one shot off your score.", when: "Valid in a bunker, before you play." },
  { id: 'close-shave', name: "Close Shave", number: 32, type: 'permit', timing: 'during',
    rule: "If this shot stops within a flagstick's length of the hole, or goes in, take one shot off your score.", when: "Valid within 50 yards, off the green." },
  { id: 'casting-vote', name: "Casting Vote", number: 33, type: 'permit', timing: 'before',
    rule: "If scores are tied on this hole, the bearer wins it.", when: "Hand in before teeing off." },
  { id: 'runner-up', name: "Runner-Up", number: 34, type: 'permit', timing: 'before',
    rule: "If your rival wins this hole, you still score one point.", groupRule: "If a rival wins this hole, you still score one point.", when: "Hand in before teeing off." },
  { id: 'fast-track', name: "Fast Track", number: 35, type: 'permit', timing: 'during',
    rule: "Carry your ball up to 50 paces towards the hole and drop it there. It may not go on the green.", when: "Valid straight after your tee shot." },
  { id: 'ferry-ticket', name: "Ferry Ticket", number: 36, type: 'permit', timing: 'during',
    rule: "Drop on the far side of the water your ball is in, but not on the green. The usual penalty shot applies.", when: "Valid when your ball is in water." },
  { id: 'bold-claim', name: "Bold Claim", number: 37, type: 'permit', timing: 'during',
    rule: "Announce that your next shot will finish on the green. If it does, take one shot off your score.", when: "Valid more than 50 yards from the hole." },
  { id: 'club-loan', name: "Club Loan", number: 38, type: 'permit', timing: 'before',
    rule: "Borrow any one club from your rival's bag for this hole. They must hand it over politely.", groupRule: "Borrow any one club from any rival's bag for this hole. They must hand it over politely.", when: "Hand in before teeing off." },
  { id: 'shared-lift', name: "Shared Lift", number: 39, type: 'permit', timing: 'during',
    rule: "Abandon your tee shot. Play your second from beside your rival's tee shot instead, with no penalty.", groupRule: "Abandon your tee shot. Play your second from beside any rival's tee shot instead, with no penalty.", groupWhen: "Valid before any second shot.", when: "Valid before either second shot." },
  { id: 'backstop', name: "Backstop", number: 40, type: 'permit', timing: 'during',
    rule: "Your shot ran up to 20 paces past the green. Place the ball on the back edge of the green instead.", when: "Valid straight after that shot." },
  { id: 'better-angle', name: "Better Angle", number: 41, type: 'permit', timing: 'during',
    rule: "Move your ball to any spot the same distance from the hole. It may not move onto the green from off it.", when: "Valid within 30 yards of the hole." },
  { id: 'half-measures', name: "Half Measures", number: 42, type: 'permit', timing: 'during',
    rule: "Move your ball halfway to the hole, in a straight line, before you putt.", when: "Valid on the green, before your first putt." },
  { id: 'private-road', name: "Private Road", number: 43, type: 'permit', timing: 'before',
    rule: "Skip your tee shot. Drop on the fairway level with the 150-yard marker and play your third. Par 4s and 5s only.", when: "Hand in before teeing off." },
  { id: 'fresh-paper', name: "Fresh Paper", number: 44, type: 'permit', timing: 'any',
    rule: "Throw away your other slips and draw the same number of new ones.", when: "Valid if you hold another slip." },
  { id: 'side-door', name: "Side Door", number: 45, type: 'permit', timing: 'during',
    rule: "Move your ball up to ten paces from the rough to the fairway, no nearer the hole.", when: "Valid in the rough." },
  { id: 'big-finish', name: "Big Finish", number: 46, type: 'permit', timing: 'during',
    rule: "Nominate this putt. Hole it and take one shot off your score. It must be longer than a flagstick.", when: "Valid on the green, before you putt." },
  { id: 'function-tax', name: "Function Tax", number: 47, type: 'complaint', timing: 'before',
    rule: "Your rival earns one point fewer from this hole, but never less than zero. Carry-overs are not taxed.", when: "Hand in before teeing off." },
  { id: 'wrong-tool', name: "Wrong Tool", number: 48, type: 'complaint', timing: 'during',
    rule: "Your rival must play their next shot with the putter. Bunkers are exempt.", when: "Valid within 50 yards, off the green." },
  { id: 'site-survey', name: "Site Survey", number: 49, type: 'complaint', timing: 'during',
    rule: "Move your rival's ball one club length, no nearer the hole. Not into sand, water or out of bounds.", when: "Valid before their shot, off the green." },
  { id: 'other-side', name: "Other Side", number: 50, type: 'complaint', timing: 'during',
    rule: "Your rival must take their next putt the other way round, left-handed if they usually play right.", when: "Valid on the green, before they putt." },
  { id: 'wrong-number', name: "Wrong Number", number: 51, type: 'complaint', timing: 'during',
    rule: "Your rival must swap the club they have chosen for the next one up or down in their bag. You say which.", when: "Valid before their shot, off the green." },
  { id: 'sand-levy', name: "Sand Levy", number: 52, type: 'complaint', timing: 'before',
    rule: "If your rival visits a bunker on this hole, they add one shot to their score. One charge only.", when: "Hand in before teeing off." },
  { id: 'office-closed', name: "Office Closed", number: 53, type: 'complaint', timing: 'before',
    rule: "Your rival may not hand in a slip on this hole, except to overrule this one.", when: "Hand in before teeing off." },
  { id: 'short-notice', name: "Short Notice", number: 54, type: 'complaint', timing: 'during',
    rule: "Once it is clear to play, your rival has 20 seconds to hit their next shot. Any longer adds one shot to their score.", when: "Valid as they reach their ball." },
  { id: 'further-back', name: "Further Back", number: 55, type: 'complaint', timing: 'during',
    rule: "Move your rival's ball one flagstick's length further from the hole, on the same line. It must stay on the green.", when: "Valid on the green, before they putt." },
  { id: 'off-the-carpet', name: "Off the Carpet", number: 56, type: 'complaint', timing: 'during',
    rule: "Move your rival's ball from the fairway to the nearest light rough, no nearer the hole.", when: "Valid when they are on the fairway." },
  { id: 'proof-required', name: "Proof Required", number: 57, type: 'complaint', timing: 'during',
    rule: "Your rival must hit the putt they just holed once more. If they miss, they add one shot to their score.", when: "Valid if it was longer than a flagstick." },
  { id: 'no-confidence', name: "No Confidence", number: 58, type: 'complaint', timing: 'during',
    rule: "Declare that your rival's next shot will miss the green. Right, they add one shot. Wrong, they take one off.", when: "Valid when they are 50 to 100 yards out." },
  { id: 'thank-you-note', name: "Thank-You Note", number: 59, type: 'complaint', timing: 'during',
    rule: "Your rival must thank their ball aloud after every shot until holed out. Forgetting adds one shot, once only.", groupWhen: "Valid once everyone has teed off.", when: "Valid once both have teed off." },
  { id: 'feet-together', name: "Feet Together", number: 60, type: 'complaint', timing: 'during',
    rule: "Your rival must play their next shot with their feet touching. Bunkers and steep slopes are exempt.", when: "Valid within 100 yards, off the green." },
];

export type ChaosId = 'musical-balls' | 'one-hand' | 'pass-it-on' | 'jackpot'
  | 'peg-shortage' | 'early-arrival' | 'eyes-up' | 'putter-swap' | 'underdog'
  | 'extra-post' | 'open-files' | 'stuck-record' | 'second-reading' | 'generous-mood'
  | 'lucky-seven' | 'blackout';

/** Any other business: turns up without warning and changes the hole for everyone. */
export interface ChaosCard { id: ChaosId; name: string; rule: string; /** Wording for three or four players. */ groupRule?: string; joke: string; }

export const CHAOS: readonly ChaosCard[] = [
  { id: 'musical-balls', name: 'Musical Balls', rule: "Swap balls after the tee shots.", groupRule: "After the tee shots, everyone plays the next player's ball.", joke: "No sulking." },
  { id: 'one-hand', name: 'One Hand', rule: "Both players must take their first putt one-handed.", groupRule: "Everyone must take their first putt one-handed.", joke: "Either hand will do." },
  { id: 'pass-it-on', name: 'Pass It On', rule: "Your envelopes have been swapped. Look again.", groupRule: "Every envelope has moved along one player. Look again.", joke: "Nobody saw who did it." },
  { id: 'jackpot', name: 'Jackpot', rule: "This hole counts double. Points carried over don't.", joke: "The treasurer is lying down." },
  { id: 'peg-shortage', name: "Peg Shortage", rule: "The tee pegs have run out. You both play your tee shots off the ground.", groupRule: "The tee pegs have run out. Everyone plays their tee shot off the ground.", joke: "A stern letter has been sent." },
  { id: 'early-arrival', name: "Early Arrival", rule: "You both play this hole from the forward tee.", groupRule: "Everyone plays this hole from the forward tee.", joke: "No swaggering." },
  { id: 'eyes-up', name: "Eyes Up", rule: "On your first putts, you both look at the hole, not the ball.", groupRule: "On your first putts, everyone looks at the hole, not the ball.", joke: "Trust the process." },
  { id: 'putter-swap', name: "Putter Swap", rule: "Swap putters for this hole. Left-handers may decline.", groupRule: "Pass your putters along one player for this hole. Left-handers may decline.", joke: "Wipe the grip first." },
  { id: 'underdog', name: "Underdog", rule: "If this hole is tied, whoever is behind in the match wins it.", groupRule: "If the top scores are tied, the tied player furthest behind in the match wins the hole.", joke: "The leader's objection is noted." },
  { id: 'extra-post', name: "Extra Post", rule: "You both draw one more slip after this hole.", groupRule: "Everyone draws one more slip after this hole.", joke: "File it neatly." },
  { id: 'open-files', name: "Open Files", rule: "Show each other your slips now.", joke: "No gasping." },
  { id: 'stuck-record', name: "Stuck Record", rule: "Play your second shot with the same club as your first. Bunkers and putts are exempt.", joke: "Play your second shot with... sorry." },
  { id: 'second-reading', name: "Second Reading", rule: "Read your rival's first putt and tell them the truth. They may ignore it.", groupRule: "Read the next player's first putt and tell them the truth. They may ignore it.", joke: "They probably should." },
  { id: 'generous-mood', name: "Generous Mood", rule: "Every second putt counts as holed.", joke: "Be bold with the first." },
  { id: 'lucky-seven', name: "Lucky Seven", rule: "Inside 30 yards, use a 7-iron. Bunkers and putts are exempt.", joke: "Leave the wedge alone." },
  { id: 'blackout', name: "Blackout", rule: "No GPS, lasers or yardage signs on this hole.", joke: "Squint and hope." },
];

/** Slips that change a score, so they only mean something when full scores are being compared. */
export const CHANGES_SCORE: readonly PersonalId[] = [
  'safety-net', 'good-conduct', 'sand-allowance', 'close-shave', 'bold-claim', 'big-finish', 'sand-levy', 'short-notice',
  'proof-required', 'no-confidence', 'thank-you-note',
];

const index = <T extends { id: string }>(list: readonly T[]) => Object.fromEntries(list.map((c) => [c.id, c])) as Record<string, T>;
const formats = index(FORMATS), personals = index(PERSONALS), chaos = index(CHAOS);
export const formatCard = (id: FormatId): FormatCard => formats[id]!;
export const personalCard = (id: PersonalId): PersonalCard => personals[id]!;
export const chaosCard = (id: ChaosId): ChaosCard => chaos[id]!;
export const isChaos = (id: string): id is ChaosId => id in chaos;

/** Business that contradict or spoil a notice, so the two never appear on the same hole. */
const CLASHES: Partial<Record<ChaosId, readonly FormatId[]>> = {
  'stuck-record': ['single-use', 'light-bag', 'old-faithful'],
  'lucky-seven': ['putter-country', 'single-use', 'light-bag', 'old-faithful'],
  'generous-mood': ['putt-audit', 'long-distance'],
  'one-hand': ['long-distance'],
  'musical-balls': ['joint-custody', 'merger', 'allies', 'three-motions', 'progress-report'],
  underdog: ['joint-custody', 'merger', 'allies', 'call-it', 'clean-sheet', 'terms-of-duty', 'heavy-crown', 'bidding-war'],
};
export const clash = (chaosId: ChaosId, format: FormatId) => CLASHES[chaosId]?.includes(format) ?? false;

/** Unusual pars are treated as the nearest one the deck knows about. */
export const suitsPar = (card: FormatCard, par: number) => card.pars.includes(Math.min(5, Math.max(3, par)));

// ---------- wording for two players, or for three and four ----------
export const ruleFor = (c: { rule: string; groupRule?: string }, players: number) => (players > 2 && c.groupRule) || c.rule;
export const whenFor = (c: PersonalCard, players: number) => (players > 2 && c.groupWhen) || c.when;
