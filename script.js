// 1. STATE & SETUP
let currentScene = 1;
let phoneData = [];

const margin = { top: 40, right: 30, bottom: 60, left: 60 };
const width = 900 - margin.left - margin.right;
const height = 600 - margin.top - margin.bottom;

const svg = d3.select("#chart-area")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
  .append("g")
    .attr("transform", `translate(${margin.left}, ${margin.top})`);

const tooltip = d3.select("#tooltip");

// 2. SCALES
const xScale = d3.scaleLinear().range([0, width]);
const yScale = d3.scaleLinear().range([height, 0]);
const radiusScale = d3.scaleSqrt().range([4, 20]); // Use sqrt for area perception

// 3. AXES
const xAxis = svg.append("g").attr("transform", `translate(0, ${height})`);
const yAxis = svg.append("g");

// Axis Labels
svg.append("text")
    .attr("class", "axis-label")
    .attr("text-anchor", "middle")
    .attr("x", width / 2)
    .attr("y", height + margin.bottom - 15)
    .text("Price (₹)");

svg.append("text")
    .attr("class", "axis-label")
    .attr("text-anchor", "middle")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", -margin.left + 20)
    .text("Rating (out of 100)");

// 4. DATA LOADING & CLEANING
d3.csv("smartphones.csv").then(data => {
    // Clean and filter data
    data.forEach(d => {
        d.price = +d.price.replace(/₹|,/g, '');
        d.rating = +d.rating;
        d.ram = parseInt(d.ram); // Extracts the number from "12 GB RAM" etc.
    });

    // Filter out phones with no rating, no price, or no RAM info
    phoneData = data.filter(d => d.rating && d.price > 0 && d.ram);

    // Set scale domains
    xScale.domain([0, d3.max(phoneData, d => d.price)]).nice();
    yScale.domain([60, 90]); // Focus on a reasonable rating range
    radiusScale.domain(d3.extent(phoneData, d => d.ram));

    // Draw axes
    xAxis.call(d3.axisBottom(xScale).tickFormat(d => `₹${(d/1000).toFixed(0)}k`));
    yAxis.call(d3.axisLeft(yScale));
    
    // Initial draw of the first scene
    drawScene(currentScene);
});

// 5. DRAW SCENE FUNCTION (The Narrative Controller)
function drawScene(scene) {
    // Clear previous annotations
    svg.select(".annotation-group").remove();

    const circles = svg.selectAll("circle")
        .data(phoneData, d => d.model);

    // Enter + Update pattern
    circles.enter()
        .append("circle")
        .attr("cx", d => xScale(d.price))
        .attr("cy", d => yScale(d.rating))
      .merge(circles)
        .transition().duration(1000)
        .attr("cx", d => xScale(d.price))
        .attr("cy", d => yScale(d.rating))
        .attr("r", d => (scene === 3 ? radiusScale(d.ram) : 7))
        .attr("fill", d => {
            if (scene === 1) return "#6c757d"; // Grey
            if (scene === 2) {
                if (d.price < 30000 && d.rating > 84) return "#28a745"; // Green (High Value)
                if (d.price > 80000 && d.rating < 83) return "#dc3545"; // Red (Overpriced?)
                return "#adb5bd"; // Faded grey
            }
            return "#007bff"; // Blue for Scene 3
        })
        .attr("opacity", 0.7);

    // Call scene-specific handlers
    if (scene === 1) handleScene1();
    else if (scene === 2) handleScene2();
    else if (scene === 3) handleScene3();
    
    updateButtons();
}

// 6. SCENE-SPECIFIC LOGIC HANDLERS
function handleScene1() {
    disableTooltips();
    const annotations = [{
        note: {
            label: "Generally, as the price of a smartphone increases, its user rating tends to be higher. But the relationship isn't perfect.",
            title: "The General Trend",
            wrap: 250
        },
        x: xScale(60000), y: yScale(85),
        dy: -50, dx: 50
    }];
    makeAnnotations(annotations);
}

function handleScene2() {
    enableTooltips();
    const annotations = [
        { note: { label: "These phones offer high ratings (>84) for a relatively low price (< ₹30,000).", title: "High-Value Champions" },
          x: xScale(20000), y: yScale(86), dy: -100, dx: 0,
          connector: { end: "arrow" }
        },
        { note: { label: "Conversely, some of the most expensive phones don't always receive the top user ratings.", title: "Expensive Disappointments?" },
          x: xScale(120000), y: yScale(78), dy: 120, dx: 0,
          connector: { end: "arrow" }
        }
    ];
    makeAnnotations(annotations);
}

function handleScene3() {
    enableTooltips();
    const annotations = [{
        note: {
            label: "The size of each circle now represents its RAM. Bigger circles mean more RAM. Notice how powerful phones exist at many price points. Hover to explore!",
            title: "Explore by RAM",
            wrap: 250
        },
        x: xScale(40000), y: yScale(65),
        dy: 0, dx: 150
    }];
    makeAnnotations(annotations);
}

// 7. HELPER FUNCTIONS
function makeAnnotations(annotations) {
    const make = d3.annotation()
        .type(d3.annotationCalloutElbow)
        .annotations(annotations);
    svg.append("g")
        .attr("class", "annotation-group")
        .call(make);
}

function enableTooltips() {
    svg.selectAll("circle")
        .on("mouseover", function(event, d) {
            tooltip.classed("hidden", false)
                .style("left", (event.pageX + 15) + "px")
                .style("top", (event.pageY - 28) + "px");
            
            tooltip.select("#model-name").text(d.model);
            tooltip.select("#price-value").text(`₹${d.price.toLocaleString('en-IN')}`);
            tooltip.select("#rating-value").text(`${d.rating} / 100`);
            
            if(currentScene === 3) {
                tooltip.select("#ram-info").style("display", "block");
                tooltip.select("#ram-value").text(d.ram);
            } else {
                tooltip.select("#ram-info").style("display", "none");
            }
        })
        .on("mouseout", function() {
            tooltip.classed("hidden", true);
        });
}

function disableTooltips() {
    svg.selectAll("circle").on("mouseover", null).on("mouseout", null);
}

// 8. TRIGGERS (NAVIGATION)
d3.select("#next-btn").on("click", () => {
    if (currentScene < 3) {
        currentScene++;
        drawScene(currentScene);
    }
});

d3.select("#prev-btn").on("click", () => {
    if (currentScene > 1) {
        currentScene--;
        drawScene(currentScene);
    }
});

function updateButtons() {
    d3.select("#prev-btn").attr("disabled", currentScene === 1 ? true : null);
    d3.select("#next-btn").attr("disabled", currentScene === 3 ? true : null);
}