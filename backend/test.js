
fetch("http://localhost:3000/api/items", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        name: "Wireless Headphones",
        category: "Electronics",
        type: "Lost",
        location: "Library"
    })
})
.then(response => response.json())
.then(data => console.log(data))
.catch(error => console.log(error));
