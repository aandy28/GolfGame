// Made by scripts/site-cards.mjs. Don't edit by hand.
const CARDS = [
 {
  "kind": "notice",
  "name": "Straight Fight",
  "text": "Lowest net score wins. No tricks.",
  "foot": "The Committee apologises for the lack of interference.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Light Bag",
  "text": "Three clubs and a putter are permitted.",
  "foot": "The rest stay in the bag, however much you plead.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Old Faithful",
  "text": "One club and a putter each.",
  "foot": "Choose wisely. No exchanges.",
  "points": 3
 },
 {
  "kind": "notice",
  "name": "Big Stick Ban",
  "text": "Drivers are prohibited on this hole.",
  "foot": "The greenkeeper has seen enough.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Pin Hunter",
  "text": "Nearest the pin from the tee wins, on or off the green.",
  "foot": "Pacing it out in small steps will be noticed.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Last Fifty",
  "text": "Count only shots from inside 50 yards. No handicap shots.",
  "foot": "What happened before is between you and the trees.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Call It",
  "text": "Announce your net score before teeing off. Everyone who gets it exactly right scores.",
  "foot": "Optimism is not a defence.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Best of Two",
  "text": "Hit two tee shots. Play the better one.",
  "foot": "The other never happened.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Duel",
  "text": "Win by two or more net shots for an extra point.",
  "foot": "Seconds may hold the flag.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "The Heist",
  "text": "The winner scores a point and takes one from their rival.",
  "foot": "The Committee saw nothing.",
  "points": 1
 },
 {
  "kind": "notice",
  "name": "Unlikely Allies",
  "text": "Share one ball and take alternate shots. Bogey or better and you each draw a slip.",
  "foot": "Blame shall be divided equally.",
  "points": 0
 },
 {
  "kind": "notice",
  "name": "Bidding War",
  "text": "Take turns bidding the net score you will make, going lower until someone passes. The last bidder must make it.",
  "foot": "Pride is not refundable.",
  "points": 3
 },
 {
  "kind": "notice",
  "name": "Long and Legal",
  "text": "Longest tee shot to finish on the fairway wins. If neither finds it, the points carry over.",
  "foot": "Distance in the wrong direction is not distance.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Second Opinion",
  "text": "Hit two tee shots each. Your rival picks which one you play.",
  "foot": "They will consider only your best interests.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "First Aboard",
  "text": "Count only shots taken to reach the green, penalties included, less any handicap shots. Fewest wins. Holing out counts.",
  "foot": "Putting is a separate department.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "The Putt Audit",
  "text": "Fewest putts wins. Only putts from on the green count. A chip-in counts as one putt.",
  "foot": "Every one of them has been noted.",
  "points": 1
 },
 {
  "kind": "notice",
  "name": "Progress Report",
  "text": "Nearest the hole wins after two shots on a par 4, or three on a par 5. Penalties count as shots.",
  "foot": "Early promise will be recorded. So will the other thing.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Extra Business",
  "text": "Once both have holed out, each hits one putt from the same spot on the fringe. Nearest the hole wins.",
  "foot": "Then kindly vacate the green.",
  "points": 1
 },
 {
  "kind": "notice",
  "name": "Three Motions",
  "text": "Win two of three: first on the green, nearest once both are on, first to hole out. Furthest from the hole always plays first.",
  "foot": "All in favour, say nothing and putt.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "The Shortlist",
  "text": "Offer your rival three of your clubs. They choose which one you tee off with. Lowest net score wins.",
  "foot": "The interview process is a formality.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Single Use",
  "text": "No club may be used twice on this hole. The putter is exempt. Lowest net score wins.",
  "foot": "That 5-iron has waited years for this.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Early Credit",
  "text": "Whoever is nearer the hole after the tee shots takes one shot off their score. Lowest net score wins.",
  "foot": "The Committee rewards a good first impression.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Get On With It",
  "text": "No practice swings or practice putts. Each one adds a shot to your score. Lowest net score wins.",
  "foot": "The group behind has written to thank us.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Clean Sheet",
  "text": "Avoid bunkers, penalty shots and three-putts for the whole hole and you score. Both players can.",
  "foot": "Nobody asked how many shots it took.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Putter Country",
  "text": "Within ten paces of the green, only the putter may be used. Bunkers are exempt. Lowest net score wins.",
  "foot": "Your chipping has been discussed at length.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Wedge Embargo",
  "text": "Nothing more lofted than a 9-iron may be used. Bunkers are exempt. Lowest net score wins.",
  "foot": "Keep it low. Keep it civil.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Joint Custody",
  "text": "Both tee off. Pick one ball and take alternate shots, other player first. Bogey or better and you each draw a slip.",
  "foot": "The abandoned ball gets every other weekend.",
  "points": 0
 },
 {
  "kind": "notice",
  "name": "The Merger",
  "text": "Both play every shot from wherever the better ball lies. Bogey or better and you each draw a slip.",
  "foot": "Two swings. Between them, possibly one good one.",
  "points": 0
 },
 {
  "kind": "notice",
  "name": "Heavy Crown",
  "text": "The player ahead must make net bogey or better, or their rival wins. If level, the lower handicap is on the spot.",
  "foot": "Leadership has its paperwork.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Strict Silence",
  "text": "After the first tee shot, the first to speak adds one shot to their score. Fore, and anything a card requires, are exempt.",
  "foot": "Sighing is under review.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Pin High",
  "text": "Tee shot nearest to level with the flag wins, however far left or right. Short and long count the same.",
  "foot": "The car park is technically eligible.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Straight Bat",
  "text": "Tee shot nearest the middle of the fairway wins, whatever its length. It must finish on the fairway.",
  "foot": "Dull golf, warmly encouraged.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "The Standard",
  "text": "Lowest net score wins, but only if it is net par or better. Otherwise the points carry over.",
  "foot": "Winning badly is no longer accepted.",
  "points": 3
 },
 {
  "kind": "notice",
  "name": "Terms of Duty",
  "text": "Your rival sets your task: hit the fairway, take two putts or fewer, or make net par. Do it and you score.",
  "foot": "Complaints about your task may be filed in the pond.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Long Distance",
  "text": "Longest putt holed wins. It must be longer than the flagstick, and no putts are given. If neither is, points carry over.",
  "foot": "Leaving it short on purpose will be suspected.",
  "points": 2
 },
 {
  "kind": "notice",
  "name": "Time Called",
  "text": "Play par plus your handicap shots, then stop. Nearest the hole wins. If both have holed out, lowest net score wins.",
  "foot": "Last orders were announced on the tee.",
  "points": 2
 },
 {
  "kind": "permit",
  "name": "Do-Over",
  "text": "The last shot is struck from the record. Play it again. Putts are exempt.",
  "foot": "Valid straight after your shot.",
  "number": 13
 },
 {
  "kind": "permit",
  "name": "Nudge",
  "text": "The bearer may move their ball one club length, no nearer the hole.",
  "foot": "Valid at any time in play.",
  "number": 14
 },
 {
  "kind": "permit",
  "name": "Out of Jail",
  "text": "The bearer is released from the trees. Drop on the nearest fairway, no nearer the hole, no penalty.",
  "foot": "Valid in the trees.",
  "number": 15
 },
 {
  "kind": "permit",
  "name": "Beach Pass",
  "text": "The bearer may leave a bunker by the back door. Drop behind it, no penalty.",
  "foot": "Valid in a bunker.",
  "number": 16
 },
 {
  "kind": "permit",
  "name": "Forgiven",
  "text": "One penalty stroke is struck from the record. Leave it off your score.",
  "foot": "Valid after a penalty.",
  "number": 17
 },
 {
  "kind": "permit",
  "name": "Good Enough",
  "text": "Any putt within a flagstick's length counts as holed in one putt.",
  "foot": "Valid on the green.",
  "number": 18
 },
 {
  "kind": "permit",
  "name": "Head Start",
  "text": "The bearer may play this hole from the forward tee.",
  "foot": "Hand in before teeing off.",
  "number": 19
 },
 {
  "kind": "permit",
  "name": "Safety Net",
  "text": "Your score on this hole cannot be worse than net bogey.",
  "foot": "Hand in before teeing off.",
  "number": 20
 },
 {
  "kind": "permit",
  "name": "Double Down",
  "text": "Double what you earn from this hole. Score nothing and you lose a point.",
  "foot": "Hand in before teeing off.",
  "number": 21
 },
 {
  "kind": "permit",
  "name": "Copycat",
  "text": "Use the last slip anyone handed in, as if it were yours.",
  "foot": "Valid when that slip would be.",
  "number": 25
 },
 {
  "kind": "complaint",
  "name": "Club Thief",
  "text": "One of your rival's clubs is confiscated for this hole. The putter may not be seized.",
  "foot": "Hand in before teeing off.",
  "number": 22
 },
 {
  "kind": "complaint",
  "name": "Again, Please",
  "text": "That shot was far too good. Your rival shall play it again. Putts are exempt.",
  "foot": "Hand in straight after their shot.",
  "number": 23
 },
 {
  "kind": "complaint",
  "name": "Not So Fast",
  "text": "The slip your rival has just handed in is overruled.",
  "foot": "Hand in at once.",
  "number": 24
 },
 {
  "kind": "complaint",
  "name": "Blind Swap",
  "text": "Give up one of your slips and take one of theirs, sight unseen.",
  "foot": "Valid at any time.",
  "number": 26
 },
 {
  "kind": "permit",
  "name": "Two-Putt Deal",
  "text": "Count two putts and pick up, wherever your ball is on the green.",
  "foot": "Valid on the green, before your first putt.",
  "number": 27
 },
 {
  "kind": "permit",
  "name": "Rehearsal",
  "text": "Hit one practice putt from your spot first. It does not count, even if it goes in.",
  "foot": "Valid on the green, before any putt.",
  "number": 28
 },
 {
  "kind": "permit",
  "name": "Presumed Found",
  "text": "Your lost ball is presumed found. Drop where it vanished, no nearer the hole, and add one penalty shot only.",
  "foot": "Valid when your ball is lost.",
  "number": 29
 },
 {
  "kind": "permit",
  "name": "Good Conduct",
  "text": "If your tee shot finishes on the fairway, or on the green at a par 3, take one shot off your score.",
  "foot": "Hand in before teeing off.",
  "number": 30
 },
 {
  "kind": "permit",
  "name": "Sand Allowance",
  "text": "Get out of this bunker with your next shot and take one shot off your score.",
  "foot": "Valid in a bunker, before you play.",
  "number": 31
 },
 {
  "kind": "permit",
  "name": "Close Shave",
  "text": "If this shot stops within a flagstick's length of the hole, or goes in, take one shot off your score.",
  "foot": "Valid within 50 yards, off the green.",
  "number": 32
 },
 {
  "kind": "permit",
  "name": "Casting Vote",
  "text": "If scores are tied on this hole, the bearer wins it.",
  "foot": "Hand in before teeing off.",
  "number": 33
 },
 {
  "kind": "permit",
  "name": "Runner-Up",
  "text": "If your rival wins this hole, you still score one point.",
  "foot": "Hand in before teeing off.",
  "number": 34
 },
 {
  "kind": "permit",
  "name": "Fast Track",
  "text": "Carry your ball up to 50 paces towards the hole and drop it there. It may not go on the green.",
  "foot": "Valid straight after your tee shot.",
  "number": 35
 },
 {
  "kind": "permit",
  "name": "Ferry Ticket",
  "text": "Drop on the far side of the water your ball is in, but not on the green. The usual penalty shot applies.",
  "foot": "Valid when your ball is in water.",
  "number": 36
 },
 {
  "kind": "permit",
  "name": "Bold Claim",
  "text": "Announce that your next shot will finish on the green. If it does, take one shot off your score.",
  "foot": "Valid more than 50 yards from the hole.",
  "number": 37
 },
 {
  "kind": "permit",
  "name": "Club Loan",
  "text": "Borrow any one club from your rival's bag for this hole. They must hand it over politely.",
  "foot": "Hand in before teeing off.",
  "number": 38
 },
 {
  "kind": "permit",
  "name": "Shared Lift",
  "text": "Abandon your tee shot. Play your second from beside your rival's tee shot instead, with no penalty.",
  "foot": "Valid before either second shot.",
  "number": 39
 },
 {
  "kind": "permit",
  "name": "Backstop",
  "text": "Your shot ran up to 20 paces past the green. Place the ball on the back edge of the green instead.",
  "foot": "Valid straight after that shot.",
  "number": 40
 },
 {
  "kind": "permit",
  "name": "Better Angle",
  "text": "Move your ball to any spot the same distance from the hole. It may not move onto the green from off it.",
  "foot": "Valid within 30 yards of the hole.",
  "number": 41
 },
 {
  "kind": "permit",
  "name": "Half Measures",
  "text": "Move your ball halfway to the hole, in a straight line, before you putt.",
  "foot": "Valid on the green, before your first putt.",
  "number": 42
 },
 {
  "kind": "permit",
  "name": "Private Road",
  "text": "Skip your tee shot. Drop on the fairway level with the 150-yard marker and play your third. Par 4s and 5s only.",
  "foot": "Hand in before teeing off.",
  "number": 43
 },
 {
  "kind": "permit",
  "name": "Fresh Paper",
  "text": "Throw away your other slips and draw the same number of new ones.",
  "foot": "Valid if you hold another slip.",
  "number": 44
 },
 {
  "kind": "permit",
  "name": "Side Door",
  "text": "Move your ball up to ten paces from the rough to the fairway, no nearer the hole.",
  "foot": "Valid in the rough.",
  "number": 45
 },
 {
  "kind": "permit",
  "name": "Big Finish",
  "text": "Nominate this putt. Hole it and take one shot off your score. It must be longer than a flagstick.",
  "foot": "Valid on the green, before you putt.",
  "number": 46
 },
 {
  "kind": "complaint",
  "name": "Function Tax",
  "text": "Your rival earns one point fewer from this hole, but never less than zero. Carry-overs are not taxed.",
  "foot": "Hand in before teeing off.",
  "number": 47
 },
 {
  "kind": "complaint",
  "name": "Wrong Tool",
  "text": "Your rival must play their next shot with the putter. Bunkers are exempt.",
  "foot": "Valid within 50 yards, off the green.",
  "number": 48
 },
 {
  "kind": "complaint",
  "name": "Site Survey",
  "text": "Move your rival's ball one club length, no nearer the hole. Not into sand, water or out of bounds.",
  "foot": "Valid before their shot, off the green.",
  "number": 49
 },
 {
  "kind": "complaint",
  "name": "Other Side",
  "text": "Your rival must take their next putt the other way round, left-handed if they usually play right.",
  "foot": "Valid on the green, before they putt.",
  "number": 50
 },
 {
  "kind": "complaint",
  "name": "Wrong Number",
  "text": "Your rival must swap the club they have chosen for the next one up or down in their bag. You say which.",
  "foot": "Valid before their shot, off the green.",
  "number": 51
 },
 {
  "kind": "complaint",
  "name": "Sand Levy",
  "text": "If your rival visits a bunker on this hole, they add one shot to their score. One charge only.",
  "foot": "Hand in before teeing off.",
  "number": 52
 },
 {
  "kind": "complaint",
  "name": "Office Closed",
  "text": "Your rival may not hand in a slip on this hole, except to overrule this one.",
  "foot": "Hand in before teeing off.",
  "number": 53
 },
 {
  "kind": "complaint",
  "name": "Short Notice",
  "text": "Once it is clear to play, your rival has 20 seconds to hit their next shot. Any longer adds one shot to their score.",
  "foot": "Valid as they reach their ball.",
  "number": 54
 },
 {
  "kind": "complaint",
  "name": "Further Back",
  "text": "Move your rival's ball one flagstick's length further from the hole, on the same line. It must stay on the green.",
  "foot": "Valid on the green, before they putt.",
  "number": 55
 },
 {
  "kind": "complaint",
  "name": "Off the Carpet",
  "text": "Move your rival's ball from the fairway to the nearest light rough, no nearer the hole.",
  "foot": "Valid when they are on the fairway.",
  "number": 56
 },
 {
  "kind": "complaint",
  "name": "Proof Required",
  "text": "Your rival must hit the putt they just holed once more. If they miss, they add one shot to their score.",
  "foot": "Valid if it was longer than a flagstick.",
  "number": 57
 },
 {
  "kind": "complaint",
  "name": "No Confidence",
  "text": "Declare that your rival's next shot will miss the green. Right, they add one shot. Wrong, they take one off.",
  "foot": "Valid when they are 50 to 100 yards out.",
  "number": 58
 },
 {
  "kind": "complaint",
  "name": "Thank-You Note",
  "text": "Your rival must thank their ball aloud after every shot until holed out. Forgetting adds one shot, once only.",
  "foot": "Valid once both have teed off.",
  "number": 59
 },
 {
  "kind": "complaint",
  "name": "Feet Together",
  "text": "Your rival must play their next shot with their feet touching. Bunkers and steep slopes are exempt.",
  "foot": "Valid within 100 yards, off the green.",
  "number": 60
 },
 {
  "kind": "telegram",
  "name": "Musical Balls",
  "lines": [
   "SWAP BALLS AFTER",
   "THE TEE SHOTS STOP",
   "NO SULKING STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "One Hand",
  "lines": [
   "FIRST PUTTS TO BE",
   "ONE HANDED STOP",
   "BOTH PLAYERS STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Pass It On",
  "lines": [
   "ENVELOPES HAVE BEEN",
   "SWAPPED STOP",
   "LOOK AGAIN STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Jackpot",
  "lines": [
   "THIS HOLE COUNTS",
   "DOUBLE STOP",
   "CARRY OVERS DO NOT STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Peg Shortage",
  "lines": [
   "TEE PEGS HAVE RUN OUT",
   "PLAY OFF THE GROUND STOP",
   "BOTH PLAYERS STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Early Arrival",
  "lines": [
   "BOTH TO PLAY FROM THE",
   "FORWARD TEE STOP",
   "NO SWAGGERING STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Eyes Up",
  "lines": [
   "LOOK AT HOLE NOT BALL",
   "ON FIRST PUTTS STOP",
   "BOTH PLAYERS STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Putter Swap",
  "lines": [
   "SWAP PUTTERS FOR",
   "THIS HOLE STOP",
   "LEFTIES MAY DECLINE STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Underdog",
  "lines": [
   "IF THIS HOLE IS TIED",
   "WHOEVER IS BEHIND",
   "WINS IT STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Extra Post",
  "lines": [
   "BOTH DRAW ONE MORE SLIP",
   "AFTER THIS HOLE STOP",
   "FILE NEATLY STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Open Files",
  "lines": [
   "SHOW EACH OTHER",
   "YOUR SLIPS NOW STOP",
   "NO GASPING STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Stuck Record",
  "lines": [
   "SECOND SHOT MUST USE",
   "SAME CLUB AS FIRST STOP",
   "NOT SAND OR PUTTS STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Second Reading",
  "lines": [
   "READ RIVALS FIRST PUTT",
   "AND TELL THE TRUTH STOP",
   "THEY MAY IGNORE IT STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Generous Mood",
  "lines": [
   "ALL SECOND PUTTS COUNT",
   "AS HOLED STOP",
   "BE BOLD STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Lucky Seven",
  "lines": [
   "INSIDE 30 YARDS USE",
   "A SEVEN IRON STOP",
   "NOT SAND OR PUTTS STOP"
  ]
 },
 {
  "kind": "telegram",
  "name": "Blackout",
  "lines": [
   "NO GPS LASERS OR",
   "YARDAGE SIGNS STOP",
   "GUESS LIKE GENTRY STOP"
  ]
 }
];
