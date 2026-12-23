"""The photo booth: four ink-on-paper films for first-time counters."""

import itertools
import json
import sys
from pathlib import Path

import numpy as np
from manim import (
    DOWN, PI, RIGHT, UP, Create, Dot, FadeIn, FadeOut, LaggedStart, Line,
    Scene, SVGMobject, VGroup,
)

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / '.agents/skills/manim-visualizations/scripts'))
from math_svg import (  # noqa: E402
    INK, INK_MUTED, INK_RULE, PAPER_BG, SLATE, TERRACOTTA, math_mobject,
    mono_text, serif_text,
)

FRIENDS = ROOT / 'public/lessons' / HERE.name / 'friends'
NAMES = ('Ada', 'Ben', 'Cleo', 'Dan', 'Eve', 'Finn', 'Gia', 'Hugo', 'Ivy', 'Jay')
PAIRS = list(itertools.combinations(range(4), 2))


def at(x, y):
    return np.array([x, y, 0.0])


def label(words, x, y, size=28, color=INK):
    return serif_text(words, font_size=size, color=color).move_to(at(x, y))


def note(words, x, y, size=24, color=INK_MUTED):
    return serif_text(words, font_size=size, slant='ITALIC', color=color).move_to(at(x, y))


def math(tex, x, y, height=0.58, color=INK):
    return math_mobject(tex, height=height, color=color).move_to(at(x, y))


def rule(x, y, width, color=INK_RULE):
    return Line(at(x - width / 2, y), at(x + width / 2, y), stroke_width=2, color=color)


def face(i, height):
    art = SVGMobject(FRIENDS / f'{NAMES[i].lower()}.svg', height=height)
    for stroke in art:
        stroke.set_stroke(width=stroke.get_stroke_width() * height / 1.65)
    return art


def portraits(indices, height=1.7, gap=0.65, names=True):
    group = VGroup()
    for i in indices:
        person = face(i, height)
        if names:
            caption = label(NAMES[i], 0, 0, 26).next_to(person, DOWN, buff=0.18)
            person = VGroup(person, caption)
        group.add(person)
    return group.arrange(RIGHT, buff=gap)


def photo(pair, x, y):
    image = portraits(pair, 1.04, 0.12, names=False)
    text = label(' & '.join(NAMES[i] for i in pair), 0, 0, 21).next_to(image, DOWN, buff=0.12)
    return VGroup(image, text).move_to(at(x, y))


def reveal(group, lag=0.2):
    return LaggedStart(*(FadeIn(obj, shift=UP * 0.08) for obj in group), lag_ratio=lag)


class Film(Scene):
    """Anchor each piece of motion to a spoken thought, not to the previous animation."""

    def setup(self):
        self.camera.background_color = PAPER_BG
        self.times = json.loads((HERE / 'cue-times.json').read_text())[self.chapter]
        self.cues = list(self.times)

    def cue(self, name, fraction=0):
        target = self.times[name]
        if fraction:
            following = self.cues[self.cues.index(name) + 1]
            target += fraction * (self.times[following] - target)
        if target > self.time + 1 / self.camera.frame_rate:
            self.wait(target - self.time, frozen_frame=True)
        elif self.time - target > 0.25:
            raise ValueError(f'Missed {name} by {self.time - target:.2f}s')

    def clear_paper(self):
        self.play(FadeOut(*self.mobjects), run_time=0.55)


class EveryPair(Film):
    chapter = '01-every-pair'

    def construct(self):
        friends = portraits(range(4), 2.1, 1.03).move_to(at(0, 1.15))
        seats = VGroup(rule(-1.3, -1.85, 2, SLATE), rule(1.3, -1.85, 2, SLATE))
        question = note('One photo of every pair. How many?', 0, -2.76, 31, INK)
        self.play(reveal(friends, 0.42), run_time=3)
        self.cue('friends', 0.62)
        self.play(Create(seats), run_time=1.2)
        self.cue('question')
        self.play(FadeIn(question), run_time=0.8)

        self.cue('swap')
        self.play(FadeOut(question), friends.animate.scale(0.67).move_to(at(0, 2.45)), run_time=0.9)
        first = friends[0].copy()
        second = friends[1].copy()
        self.play(first.animate.scale(1.25).move_to(at(-1.3, -0.48)),
                  second.animate.scale(1.25).move_to(at(1.3, -0.48)), run_time=1.45)
        self.cue('swap', 0.38)
        self.play(first.animate(path_arc=PI / 2).shift(RIGHT * 2.6),
                  second.animate(path_arc=PI / 2).shift(RIGHT * -2.6), run_time=1.6)
        swap_question = note('A new pair?', 0, -2.75, 30)
        self.play(FadeIn(swap_question), run_time=0.65)
        self.cue('same')
        self.play(FadeOut(swap_question), run_time=0.35)
        self.play(FadeIn(label('Still Ada and Ben', 0, -2.75, 30, SLATE)), run_time=0.6)

        # Each row contains just the partners who haven't had a turn yet.
        self.cue('same', 0.87)
        self.clear_paper()
        album = VGroup()
        counts = VGroup()
        for i in range(3):
            y = 1.97 - i * 1.92
            album.add(VGroup(*(photo((i, j), -4.25 + (j-i-1) * 3.25, y) for j in range(i + 1, 4))))
            counts.add(label(str(3-i), 5.12, y, 38, SLATE))
        self.cue('ada')
        self.play(FadeIn(album[0][0]), run_time=0.85)
        for j, f in [(1, 0.43), (2, 0.61)]:
            self.cue('ada', f)
            self.play(FadeIn(album[0][j], shift=UP * 0.14), run_time=0.75)
        self.cue('ada', 0.8)
        self.play(FadeIn(counts[0]), run_time=0.7)
        self.cue('ben')
        duplicate = photo((1, 0), -4.25, 0.05)
        self.play(FadeIn(duplicate), run_time=0.85)
        self.cue('ben', 0.31)
        self.play(duplicate.animate.move_to(album[0][0]).set_opacity(0), run_time=1.2)
        self.remove(duplicate)
        self.cue('rest')
        self.play(reveal(album[1], 0.6), run_time=1.85)
        self.play(FadeIn(counts[1]), run_time=0.6)
        self.cue('rest', 0.65)
        self.play(FadeIn(album[2]), FadeIn(counts[2]), run_time=0.85)

        self.cue('six')
        total = math(r'3 + 2 + 1 = 6', 3.53, 1.82, 0.52, SLATE)
        self.play(album.animate.scale(0.8).move_to(at(-2.9, 0)), FadeOut(counts), run_time=1.2)
        self.play(FadeIn(total), run_time=1.1)
        for i in range(3):
            self.cue('six', 0.46 + 0.15 * i)
            mark = rule(album[i].get_x(), album[i].get_bottom()[1] - 0.12, album[i].width, SLATE)
            self.play(Create(mark), run_time=0.55)
            self.play(FadeOut(mark), run_time=0.45)
        self.cue('read', 0.18)
        self.play(FadeIn(math(r'\binom{4}{2}=6', 3.53, 0.33, 1.11)), run_time=1)
        self.cue('read', 0.39)
        self.play(FadeIn(note('four choose two', 3.53, -0.88, 28)), run_time=0.75)
        self.cue('name', 0.25)
        self.play(FadeIn(label('a binomial coefficient', 3.53, -2.08, 26, SLATE)), run_time=0.85)
        self.cue('end')


class FortyPrints(Film):
    chapter = '02-forty-prints'

    def construct(self):
        names = VGroup(*(label(name, (i % 5 - 2) * 2.4, 1.85 - i // 5 * 1.3, 31)
                         for i, name in enumerate(NAMES)))
        limit = math('40', 0, -1.1, 0.87, SLATE)
        caption = note('prints left. Enough for every pair?', 0, -2.38, 30)
        self.play(reveal(names), run_time=2.8)
        self.cue('budget', 0.39)
        self.play(FadeIn(limit), FadeIn(caption), run_time=1)
        self.cue('seats')
        self.play(FadeOut(limit), FadeOut(caption), run_time=0.75)
        spots = [at(2.05, 1.35), at(4.55, 1.35)]
        seats = VGroup(*(VGroup(rule(p[0], 0.06, 1.93, SLATE), note(word, p[0], -0.4))
                         for p, word in zip(spots, ('left', 'right'))))
        y = lambda i: 2.32 - i * 0.55
        self.cue('seats', 0.34)
        self.play(*(name.animate.scale(0.73).move_to(at(-5.72, y(i))) for i, name in enumerate(names)),
                  FadeIn(seats), run_time=1.75)
        self.play(FadeIn(note('on the left', -5.72, 3.13, 20)), run_time=0.75)
        self.cue('one')
        ada, ben = portraits((0, 1), 1.6)
        ada.move_to(spots[0])
        ben.move_to(spots[1])
        unknown = label('?', 4.55, 1.35, 44, INK_MUTED)
        self.play(names[0].animate.set_color(SLATE), FadeIn(ada), FadeIn(unknown), run_time=1.1)

        # Row i lists all partners of i in name order, omitting i itself.
        dots = {(i, j): Dot(at(-4.35 + (j - int(j > i)) * 0.49, y(i)), radius=0.105, color=SLATE)
                for i, j in itertools.permutations(range(10), 2)}
        rows = [VGroup(*(dots[i, j] for j in range(10) if i != j)) for i in range(10)]
        nine = note('9 possible partners', 3.3, -1.68, 26, SLATE)
        self.cue('nine')
        self.play(FadeIn(nine), FadeIn(note('partners on the right', -2.4, 3.13, 20)), run_time=0.8)
        self.play(reveal(rows[0], 0.4), run_time=2)
        self.cue('rows')
        self.play(FadeOut(ada), FadeIn(ben.move_to(spots[0])), names[0].animate.set_color(INK),
                  names[1].animate.set_color(SLATE), run_time=0.85)
        self.play(reveal(rows[1]), run_time=1.35)
        self.cue('rows', 0.51)
        self.play(names[1].animate.set_color(INK), reveal(rows[2:], 0.35), run_time=3.25)
        self.cue('ninety')
        seating_count = math(r'10\times 9 = 90', 3.3, -1.66, 0.52)
        self.play(FadeOut(nine), FadeOut(ben), FadeOut(unknown), FadeIn(seating_count), run_time=1.1)
        seating_note = note('seatings', 3.3, -2.5)
        self.play(FadeIn(seating_note), run_time=0.65)

        self.cue('twin')
        ben.move_to(spots[1])
        others = VGroup(*(d for key, d in dots.items() if key not in [(0, 1), (1, 0)]))
        self.play(others.animate.set_opacity(0.22), dots[1, 0].animate.set_opacity(0.22),
                  dots[0, 1].animate.scale(1.5), names[0].animate.set_color(SLATE), run_time=0.95)
        self.play(FadeIn(ada), FadeIn(ben), run_time=1.15)
        self.cue('mirror')
        self.play(dots[1, 0].animate.set_opacity(1).set_color(TERRACOTTA).scale(1.5),
                  names[1].animate.set_color(TERRACOTTA), run_time=0.8)
        self.play(ada.animate(path_arc=PI / 2).move_to(spots[1]),
                  ben.animate(path_arc=PI / 2).move_to(spots[0]), run_time=1.5)
        same = note('2 seatings, 1 photo', 3.3, -2.5, 24, SLATE)
        self.cue('mirror', 0.57)
        self.play(FadeOut(seating_note), FadeIn(same), run_time=0.65)

        self.cue('fold')
        self.play(others.animate.set_opacity(1), dots[0, 1].animate.scale(2/3),
                  dots[1, 0].animate.scale(2/3), names[0].animate.set_color(INK),
                  names[1].animate.set_color(INK), run_time=0.8)
        twins = VGroup(*(dots[j, i] for i, j in itertools.combinations(range(10), 2)))
        self.play(twins.animate.set_color(TERRACOTTA), run_time=1.4)
        self.cue('fold', 0.54)
        self.play(LaggedStart(*(dots[j, i].animate.move_to(dots[i, j]).set_opacity(0)
                                for i, j in itertools.combinations(range(10), 2)), lag_ratio=0.042), run_time=3.85)
        self.remove(twins)
        self.cue('answer')
        answer = math(r'90\div 2=45', 3.3, -1.54, 0.55, SLATE)
        self.play(FadeOut(seating_count), FadeOut(same), FadeIn(answer), run_time=0.85)
        self.cue('answer', 0.4)
        self.play(FadeIn(math(r'\binom{10}{2}=45', -3.25, -2.53, 0.85)), run_time=0.8)
        self.cue('answer', 0.7)
        self.play(FadeIn(note('5 prints short', 3.3, -2.53, 28, TERRACOTTA)), run_time=0.9)
        self.cue('reason', 0.36)
        self.play(ben.animate(path_arc=PI / 2).move_to(spots[1]),
                  ada.animate(path_arc=PI / 2).move_to(spots[0]), run_time=1.6)
        self.cue('end')


class ThreeSeats(Film):
    chapter = '03-three-seats'

    def construct(self):
        friends = portraits(range(5), 1.56, 0.87).move_to(at(0, 1.99))
        seats = VGroup(*(rule(x, -1.18, 2, SLATE) for x in (-2.9, 0, 2.9)))
        question = note('Five friends. How many trios?', 0, -2.41, 30, INK)
        self.play(reveal(friends, 0.36), Create(seats), run_time=2.25)
        self.cue('trios', 0.45)
        self.play(FadeIn(question), run_time=0.9)
        self.cue('fill')
        self.play(FadeOut(question), run_time=0.65)
        for i, f in enumerate((0.17, 0.52, 0.76)):
            self.cue('fill', f)
            person = friends[i].copy()
            x = seats[i].get_x()
            self.play(person.animate.scale(0.77).move_to(at(x, -0.18)),
                      friends[i].animate.fade_to(PAPER_BG, 0.78),
                      FadeIn(note(f'{5-i} choices', x, -1.68, 24, SLATE)), run_time=1.15)
        self.cue('sixty')
        for i in range(3):
            self.cue('sixty', i * 0.15)
            self.play(seats[i].animate.set_stroke(width=4.2, color=TERRACOTTA), run_time=0.68)
        sixty = math(r'5\times 4\times 3=60', 0, -2.84, 0.56)
        self.cue('sixty', 0.54)
        self.play(FadeIn(sixty), run_time=0.95)
        self.cue('guess', 0.32)
        self.play(sixty.animate.shift(RIGHT * -2.48),
                  FadeIn(note('Divide by 3?', 3.38, -2.84, 29, TERRACOTTA)), run_time=1.05)

        self.cue('fix')
        self.clear_paper()
        selected = portraits(range(3), 1.97, 0.9)
        self.play(reveal(selected), run_time=1.7)
        self.cue('fix', 0.52)
        self.play(FadeIn(note('How often do these three appear?', 0, -2.37, 29)), run_time=0.75)
        self.cue('fix', 0.89)
        self.clear_paper()
        orders = list(itertools.permutations(range(3)))
        groups = VGroup()
        headers = VGroup()
        for row, (cue, f) in enumerate((('ada', 0), ('others', 0), ('others', 0.34))):
            self.cue(cue, f)
            y = 2.44 - 1.94 * row
            heading = note(NAMES[row] + ' first', -4.84, y, 25)
            headers.add(heading)
            left = portraits(orders[2*row], 1.16, 0.14, False).move_to(at(-1.27, y))
            right = left.copy()
            groups.add(left, right)
            self.play(FadeIn(heading), FadeIn(left), run_time=0.8)
            if row == 0:
                self.cue('ada', 0.35)
            self.play(right.animate.shift(RIGHT * 5.14), run_time=0.8)
            self.play(right[1].animate(path_arc=PI / 2).move_to(right[2]),
                      right[2].animate(path_arc=PI / 2).move_to(right[1]), run_time=0.9)
        self.cue('six')
        factors = math(r'3\times 2\times 1=6', 0, -3.03, 0.52, SLATE)
        self.play(headers.animate.set_color(SLATE), run_time=0.8)
        self.cue('six', 0.32)
        self.play(*(Create(rule(g[1:].get_x(), g.get_y()-0.72, g[1:].width, SLATE)) for g in groups), run_time=1.1)
        self.cue('six', 0.68)
        self.play(FadeIn(factors), run_time=0.85)

        self.cue('divide')
        self.play(*(g.animate.move_to(at(0, 1.74)).set_opacity(0) for g in groups),
                  FadeOut(headers), FadeOut(factors), *(FadeOut(m) for m in self.mobjects if isinstance(m, Line)),
                  FadeIn(selected.move_to(at(0, 1.74))), run_time=1.65)
        self.play(FadeIn(note('6 seatings of one group', 0, -0.31, 27, SLATE)), run_time=0.8)
        self.cue('divide', 0.5)
        self.play(FadeIn(math(r'\binom{5}{3}=\frac{60}{6}=10', 0, -2.05, 1.17)), run_time=1.05)
        self.cue('outside')
        self.clear_paper()
        inside = portraits(range(3), 1.6, 0.52).move_to(at(-2.42, 0.65))
        outside = portraits((3, 4), 1.6, 0.52).move_to(at(3.55, 0.65))
        self.play(FadeIn(note('inside', -2.42, 2.6)), FadeIn(note('outside', 3.55, 2.6)), run_time=0.65)
        questions = VGroup(*(label('?', p.get_x(), 0.65, 42, INK_MUTED) for p in inside))
        self.cue('outside', 0.25)
        self.play(FadeIn(questions), reveal(outside), run_time=1.45)
        self.cue('complement')
        self.play(FadeOut(questions), reveal(inside, 0.55), run_time=2.35)
        self.cue('complement', 0.39)
        self.play(FadeIn(math(r'\binom{5}{3}=\binom{5}{2}=10', 0, -2.03, 1.08, SLATE)), run_time=1.05)
        self.cue('end')


def record(pattern, height=0.44, colored=True):
    letters = VGroup()
    for ch in pattern:
        color = (SLATE if ch == 'H' else INK_MUTED) if colored else INK
        letter = mono_text(ch, color=color, font_size=30)
        letter.height = height
        letters.add(letter)
    return letters.arrange(RIGHT, buff=height * 0.58)


class CoinGame(Film):
    chapter = '04-coin-game'

    def construct(self):
        title = label('Four flips of a fair coin', 0, 2.58, 34)
        yours = note('You score', -3.06, 1.07, 26, SLATE)
        mine = note('I score', 3.06, 1.07, 26, TERRACOTTA)
        self.play(FadeIn(title), run_time=1.25)
        for f, heading, text in ((0.32, yours, 'exactly 2 heads'), (0.58, mine, '4 heads')):
            self.cue('game', f)
            self.play(FadeIn(heading), FadeIn(label(text, heading.get_x(), 0.21, 31)), run_time=0.85)
        self.cue('bet')
        choice = note('Which side would you take?', 0, -1.81, 30, INK)
        self.play(FadeIn(choice), run_time=0.85)
        self.cue('mine')
        self.play(FadeOut(choice), run_time=0.55)
        self.cue('mine', 0.32)
        self.play(reveal(record('HHHH').move_to(at(3.06, -1.13)), 0.6), run_time=2.1)
        self.cue('yours', 0.15)
        self.play(reveal(record('HTHT').move_to(at(-3.06, -1.13)), 0.6), run_time=2.1)
        self.cue('yours', 0.53)
        self.play(FadeIn(note('How many more?', -3.06, -2.15)), run_time=0.75)

        self.cue('return')
        self.clear_paper()
        friends = portraits(range(4), 1.91, 1.04).move_to(at(0, 1.36))
        self.play(reveal(friends), run_time=1.9)

        def under_names(pattern):
            letters = record(pattern, 0.58)
            for letter, face_above in zip(letters, friends):
                letter.move_to(at(face_above.get_x(), -0.99))
            return letters

        first = under_names('HTHT')
        self.cue('return', 0.37)
        self.play(reveal(first, 0.55), run_time=2.1)
        self.cue('return', 0.68)
        self.play(*(friends[i].animate.fade_to(PAPER_BG, 0.78) for i in (1, 3)), run_time=1)
        self.cue('example')
        self.play(*(Create(rule(friends[i].get_x(), -1.62, 0.84, SLATE)) for i in (0, 2)), run_time=1.35)
        self.play(FadeIn(note('Ada & Cleo', 0, -2.53, 30, SLATE)), run_time=0.75)
        self.cue('reverse')
        self.clear_paper()
        friends = portraits(range(4), 1.91, 1.04).move_to(at(0, 1.36))
        for i in (0, 2):
            friends[i].fade_to(PAPER_BG, 0.78)
        blanks = under_names('????')
        self.play(FadeIn(friends), FadeIn(blanks), FadeIn(note('Ben & Dan', 0, -2.53, 30, SLATE)), run_time=1.2)
        self.cue('reveal')
        answer = under_names('THTH')
        self.play(FadeOut(blanks), reveal(answer, 0.75), run_time=2.3)
        self.cue('reveal', 0.48)
        self.play(*(Create(rule(friends[i].get_x(), -1.62, 0.84, SLATE)) for i in (1, 3)), run_time=1)

        self.cue('pairs')
        self.clear_paper()
        patterns = VGroup()
        photos = VGroup()
        for i, pair in enumerate(PAIRS):
            x, y = (i % 3 - 1) * 4.14, 2.22 - i // 3 * 2.79
            photos.add(photo(pair, x, y))
            pattern = ''.join('H' if j in pair else 'T' for j in range(4))
            patterns.add(record(pattern, 0.33).move_to(at(x, y-1.23)))
        self.play(reveal(photos, 0.18), run_time=1.6)
        self.play(reveal(patterns, 0.4), run_time=2.7)
        self.cue('pairs', 0.68)
        self.play(FadeIn(math(r'\binom{4}{2}=6', 0, -2.97, 0.86)), run_time=0.75)

        self.cue('double')
        self.clear_paper()
        counts = VGroup()
        levels = []
        # Split each record into its two continuations, preserving the prefix.
        for n in range(1, 5):
            slots = []
            for i, flips in enumerate(itertools.product('HT', repeat=n)):
                # Keep each two-flip prefix in its own column as the last two flips branch vertically.
                rows = 2 ** max(0, n - 2)
                x = (i // rows - 1.5) * 3.05 if n > 1 else (i - 0.5) * 6.1
                y = 0.37 + ((rows - 1)/2 - i % rows) * 1.23
                slots.append(record(''.join(flips), 0.35, False).move_to(at(x, y)))
            levels.append(slots)
            counts.add(note(f'{2 ** n} patterns', 0, 3.13, 28, SLATE))
        self.cue('double', 0.18)
        self.play(reveal(levels[0]), FadeIn(counts[0]), run_time=0.9)
        for n, f in enumerate((0.44, 0.65, 0.81), start=1):
            self.cue('double', f)
            prefixes = [levels[n-1][i//2].copy() for i in range(len(levels[n]))]
            self.remove(*levels[n-1])
            self.play(*(p.animate.move_to(word[:-1]) for p, word in zip(prefixes, levels[n])), run_time=0.95)
            self.play(*(FadeIn(word[-1], shift=UP*0.07) for word in levels[n]),
                      FadeOut(counts[n-1]), FadeIn(counts[n]), run_time=0.75)
            self.remove(*prefixes, *(word[-1] for word in levels[n]))
            self.add(*levels[n])

        self.cue('fair')
        self.play(FadeOut(counts[3]), FadeIn(note('16 equally likely patterns', 0, 3.13, 28)), run_time=0.85)
        records = levels[-1]
        self.cue('fair', 0.47)
        self.play(records[0].animate.set_color(TERRACOTTA), records[5].animate.set_color(SLATE), run_time=1.1)
        self.cue('score')
        wins = [w for i, w in enumerate(records) if i.bit_count() == 2]
        self.play(*(word.animate.set_color(SLATE) for word in wins),
                  *(word.animate.set_opacity(0.34) for word in records[1:] if word not in wins),
                  FadeIn(label('You: 6 in 16', -3.06, -2.88, 28, SLATE)), run_time=1.3)
        self.cue('score', 0.34)
        self.play(FadeIn(label('Me: 1 in 16', 3.06, -2.88, 28, TERRACOTTA)), run_time=0.7)
        self.cue('close')
        self.clear_paper()
        self.play(FadeIn(note('What am I choosing?', 0, 3.18, 31, INK)), run_time=1.1)
        self.cue('close', 0.29)
        self.play(FadeIn(friends), run_time=0.95)
        self.cue('close', 0.48)
        self.play(reveal(answer), run_time=1.05)
        self.play(FadeIn(math(r'\binom{4}{2}=6', 0, -2.59, 1, SLATE)), run_time=0.85)
        self.cue('end')
