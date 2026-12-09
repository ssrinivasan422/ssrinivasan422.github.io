
async function includeComponents() {
    const elements = document.querySelectorAll("[data-include]");

    await Promise.all(Array.from(elements, async function (element) {
        const file = element.getAttribute("data-include");

        try {
            const response = await fetch(file);

            if (!response.ok) {
                throw new Error("Unable to load " + file);
            }

            element.outerHTML = await response.text();
        } catch (error) {
            console.error(error);
        }
    }));
}

includeComponents();
