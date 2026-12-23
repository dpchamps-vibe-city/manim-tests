# The binomial coefficient · How many photos do we need?

**Opening question.** Four friends find a photo booth. It seats two. They want one photo of every pair. How many photos should they pay for?

Start with a guess. The learner needs only counting, multiplication and the idea of sharing equally. By the end they should be able to tell when a swap matters, explain what the two numbers in “four choose two” mean, count a group without listing it, and spot a choice hidden in a game of chance.

**One picture to remember:** Ada, Ben, Cleo and Dan, in that order. Keep their faces and names consistent. Anyone can follow the lesson by pointing at the people. The symbols come after the count.

## I · What makes a new pair? · 1:34

**Ask.** “Ada and Ben swap seats. Do we need to pay for another photo?” Give the first guess four quiet seconds. After the swap, leave the two friends on screen for another two seconds before answering. The pose has changed. The pair hasn't.

**Count together.** Keep Ada seated. Bring in Ben, Cleo and Dan in turn. Save each pair as a little portrait. Move to Ben. We've already paid for Ben with Ada. Who does he still need? Wait before adding Cleo and Dan. Now Cleo only needs Dan.

- With Ada: Ada and Ben, Ada and Cleo, Ada and Dan.
- With Ben, new: Ben and Cleo, Ben and Dan.
- With Cleo, new: Cleo and Dan.

Every pair has a first name on our list. That's whose turn we took it on. So we didn't miss a pair or pay twice. Count the rows: $3+2+1=6$.

**Name the count.** Show $\binom{4}{2}=6$. Say “four choose two.” Four available, two in each group, six different groups. It's a binomial coefficient. In $\binom{n}{k}$, $n$ is how many you have and $k$ is how many you take. Choose each person at most once. Changing the order doesn't make a new group.

**Try it.** Build an album by picking two friends at a time. Try reversing a pair. Does the album grow? Can you find them all?

**Check.** What if three people fit in the booth? *Hint:* Who is standing outside? **Four trios.** Each is identified by the one friend left out.

## II · Will forty prints be enough? · 1:44

**Ask.** Ten friends arrive with the same plan: one copy of every pair. The booth has forty prints left. Would you buy more paper? Get a prediction before counting.

**Change the question briefly.** What if we kept track of who sat on the left? With Ada on the left, there are nine possible partners. She can't sit beside herself. Draw one dot per seating. Ben gets a row of nine dots too. Ten possible people on the left, each with nine partners, make $10\times9=90$ seatings.

**Find the extra copies.** Locate Ada with Ben in Ada's row. Where else did we count them? Move to Ben's row. Pair these dots, then repeat for every pair. There are exactly two orders for *each* pair, so keeping one of each gives $90\div2=45$ photos. We're five prints short. If we wanted both poses, we'd need all ninety.

**Try it.** Change the number of friends. Find the largest party forty prints can cover. Nine friends need 36; the tenth needs a photo with each of the other nine. Now keep both poses. Six friends need 30 prints, but seven would need 42.

**Check.** Six friends, one photo per pair: **15**. Now pick a photographer and someone to pose from those six: **30**. *Hint:* Would a swap change the assignment? It's the question we're asking that decides whether to divide.

## III · Do three seats mean divide by three? · 1:55

**Ask.** Five friends, three seats. Fill one seat at a time: five choices, then four, then three. That's $5\times4\times3=60$ seatings. Before dividing, ask: “How many of those sixty show just Ada, Ben and Cleo?”

**Follow one group.** Hold Ada in the first seat. Ben and Cleo can still switch. Now put Ben first, then Cleo. Keep both orders visible for each start. Three choices for the first seat, two for the next, one for the last: six ways to seat those same three friends. Any trio can do this. So $\binom{5}{3}=60\div6=10$.

**Check it another way.** Dan and Eve are outside. Who must be inside? Let the learner say the names. Every trio inside leaves exactly one pair outside, and vice versa. So $\binom{5}{3}=\binom{5}{2}$.

**Try it.** Change the size of a group. Compare the number of ways to fill the seats from *everyone* with the number of ways to rearrange *just the people in one photo*. Divide the first count by the second. Try choosing everyone, then nobody: one full group, one empty group.

**Check.** Pick three different pizza toppings from six. *Hint:* Does it matter which topping you name first? **20** sets: $6\times5\times4$ lists, six lists per pizza.

## IV · Who has the better deal? · 2:06

**Ask.** Flip a fair coin four times. Each flip is a fresh start: whatever came before, heads and tails are equally likely. You score for exactly two heads. I score for four heads. Otherwise neither scores. Which side would you take?

**Bring back the portraits.** Write `H T H T` under the four friends. A head puts the friend above it in the photo. That's Ada and Cleo. Now show just Ben and Dan. Can you reconstruct all four flips? Pause. `T H T H`. Choosing the two head positions forces the other two flips to be tails. Each winning record gives one pair, and each pair gives one winning record. The six portraits become six records.

**Compare chances.** Let each record grow two endings, heads and tails. The number of records goes from 2 to 4 to 8 to 16. Each flip is fair and independent, so the sixteen records have equal chances. `H H H H` is as likely as `H T H T` alone. But six different records win for you and only one wins for me. You're six times as likely to score, even though you win fewer than half the rounds.

**Try it.** Flip individual coins. Follow the matching portrait and see which of the sixteen records have the same number of heads. Compare one head with three, or none with four.

**Check.** Five flips, exactly two heads. How many records? *Hint:* Which two positions get the heads? **Ten**, just like the ten pairs from five friends. That's a count, not a probability.

**Optional: why the name?** A sum with two terms, like $1+x$, is a binomial. In four copies multiplied together, each copy contributes either $1$ or $x$ to a product. To make $x^2$, choose two copies to supply the $x$'s. There are six ways. The number in front of $x^2$ is called its coefficient. It's the same six we saw in the photo booth.

**Leave with a question:** “What am I choosing, and would swapping the order change the result?”

## Direction

Allow about twelve minutes with explorations, including 7:19 of film. Use a continuous, narrated scene for each question. Pause for predictions, then move the actual faces, dots or letters to show the answer. Use an opening image that invites the guess rather than giving away the result. Time motion to Paul's recorded phrases, with a final quiet hold. Warm paper, carbon ink, slate and terracotta. No decorative frames, transitions or sound effects. Ambient music stays off unless requested.

[Reference: Binomial coefficient](https://en.wikipedia.org/wiki/Binomial_coefficient)
