var canvas = document.querySelector("canvas")
canvas.width = innerWidth
canvas.height = innerHeight
var c = canvas.getContext("2d")

var dragging = false

var pos = {x: undefined, y: undefined}
var pos0 = {x: undefined, y: undefined}

class Body {
    constructor(x, y, vx, vy, color, mass) {
        this.pos = {x: x, y: y}
        this.vel = {x: vx, y: vy}
        this.acc = {x: 0, y: 0}
        this.radius = Math.cbrt(mass) * 5
        this.color = color
        this.mass = mass
        this.tail = []
    }
    draw() {
        c.beginPath()
        c.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2, false)
        c.fillStyle = this.color
        c.fill()
    }
    drawTail() {
        c.beginPath()
        c.moveTo(this.pos.x, this.pos.y)
        for (var i = 0; i < this.tail.length; i++) {
            c.lineTo(this.tail[i].x, this.tail[i].y)
        }
        c.strokeStyle = this.color
        c.lineWidth = parseInt(document.querySelector("#tail_thickness").value)
        c.lineCap = "round"
        c.stroke()
    }
    update(dt) {
        this.vel.x += this.acc.x * dt
        this.vel.y += this.acc.y * dt
        
        this.pos.x += this.vel.x * dt
        this.pos.y += this.vel.y * dt

        this.acc.x = 0
        this.acc.y = 0

        this.tail.unshift({x: this.pos.x, y: this.pos.y})
        while (this.tail.length > parseInt(document.querySelector("#tail_length").value)) {
            this.tail.pop()
        }
    }
    applyForce(x, y) {
        this.acc.x += x / this.mass
        this.acc.y += y / this.mass
    }
}

function attract(b1, b2) {
    var vect = {x: b2.pos.x - b1.pos.x, y: b2.pos.y - b1.pos.y}
    var dist = Math.hypot(vect.x, vect.y)
    if (dist !== 0) {
        var norm = {x: vect.x / dist, y: vect.y / dist}
        var force = (40000 * b1.mass * b2.mass) / (dist * dist)
        b1.applyForce(norm.x * force, norm.y * force)
        b2.applyForce(norm.x * -force, norm.y * -force)
    }
}

function collide(b1, b2) {
    var vect = {x: b2.pos.x - b1.pos.x, y: b2.pos.y - b1.pos.y}
    var dist = Math.hypot(vect.x, vect.y)
    if (dist <= b1.radius + b2.radius && dist !== 0) {
        var invM1 = 1 / b1.mass
        var invM2 = 1 / b2.mass
        var totalM = invM1 + invM2
        var overlap = b1.radius + b2.radius - dist
        var corr = overlap / totalM
        var norm = {x: vect.x / dist, y: vect.y / dist}
        var rvel = {x: b2.vel.x - b1.vel.x, y: b2.vel.y - b1.vel.y}
        var dot = norm.x * rvel.x + norm.y * rvel.y
        var e = 0.3
        var impulse = -(1 + e) * dot / totalM

        b1.pos.x -= norm.x * corr * invM1
        b1.pos.y -= norm.y * corr * invM1
        b2.pos.x += norm.x * corr * invM2
        b2.pos.y += norm.y * corr * invM2

        b1.vel.x -= impulse * norm.x / b1.mass
        b1.vel.y -= impulse * norm.y / b1.mass
        b2.vel.x += impulse * norm.x / b2.mass
        b2.vel.y += impulse * norm.y / b2.mass
    }
}

var bodies = []

canvas.addEventListener("mousedown", (e) => {
    dragging = true
    pos0.x = e.clientX
    pos0.y = e.clientY
    pos.x = pos0.x
    pos.y = pos0.y
})

window.addEventListener("mousemove", (e) => {
    if (dragging) {
        pos.x = e.clientX
        pos.y = e.clientY
    }
})

window.addEventListener("mouseup", () => {
    if (dragging == false) {
        return
    }
    dragging = false
    var vect = {x: pos0.x - pos.x, y: pos0.y - pos.y}
    bodies.push(new Body(pos0.x, pos0.y, vect.x, vect.y, document.querySelector("#color").value, parseInt(document.querySelector("#mass").value)))
})

var accumelator = 0
var targetDt = 1/60
var t0 = 0

function animate(t) {
    var dt = (t - t0) / 1000
    t0 = t
    if (isNaN(dt) || dt > 0.1) {
        dt = 0
    }
    accumelator += dt
    requestAnimationFrame(animate)
    c.clearRect(0, 0, canvas.width, canvas.height)

    if (dragging) {
        c.beginPath()
        c.moveTo(pos0.x, pos0.y)
        c.lineTo(pos.x, pos.y)
        c.strokeStyle = "white"
        c.stroke()
    }

    while (accumelator >= targetDt) {
        accumelator -= targetDt
        for (var i = 0; i < bodies.length; i++) {
            for (var j = i; j < bodies.length; j++) {
                attract(bodies[i], bodies[j])
            }
        }
        for (var i = 0; i < bodies.length; i++) {
            for (var j = i; j < bodies.length; j++) {
                collide(bodies[i], bodies[j])
            }
        }
        bodies.forEach(body => {
            body.update(targetDt)
        })
    }
    bodies.forEach(body => {
        body.drawTail()
    })
    bodies.forEach(body => {
        body.draw()
    })
}
animate()