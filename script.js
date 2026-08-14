const MODEL_URL = "./";

let model;
let webcam;
let isCameraRunning = false;

const startCameraBtn = document.getElementById("startCameraBtn");
const stopCameraBtn = document.getElementById("stopCameraBtn");
const cameraContainer = document.getElementById("camera-container");

const imageUpload = document.getElementById("imageUpload");
const uploadedImage = document.getElementById("uploadedImage");

const status = document.getElementById("status");
const result = document.getElementById("result");
const predictionContainer =
    document.getElementById("prediction-container");


// ===============================
// LOAD TEACHABLE MACHINE MODEL
// ===============================

async function loadModel() {

    try {

        status.innerText = "Loading AI Model...";

        model = await tmImage.load(
            "./model(6).json",
            "./metadata(5).json"
        );

        console.log("AI Model Loaded Successfully");

        status.innerText = "AI Model Ready ✓";

    } catch (error) {

        console.error("MODEL ERROR:", error);

        status.innerText =
            "Model could not be loaded.";

        result.innerHTML = `
            <div style="
                color:red;
                padding:15px;
                background:#ffe8e5;
                border-radius:10px;
            ">
                ❌ Model files not found.<br><br>

                Please keep these files in the
                same folder as index.html:
                <br><br>

                model(6).json<br>
                metadata(5).json<br>
                weights(6).bin
            </div>
        `;
    }
}

loadModel();


// ===============================
// CAMERA
// ===============================

startCameraBtn.addEventListener(
    "click",
    startCamera
);


async function startCamera() {

    if (!model) {

        alert("Please wait until the AI model loads.");

        return;
    }

    try {

        cameraContainer.innerHTML = "";

        webcam = new tmImage.Webcam(
            400,
            400,
            true
        );

        await webcam.setup();

        await webcam.play();

        isCameraRunning = true;

        startCameraBtn.disabled = true;
        stopCameraBtn.disabled = false;

        cameraContainer.appendChild(
            webcam.canvas
        );

        status.innerText =
            "Camera is running...";

        cameraLoop();

    } catch (error) {

        console.error(error);

        alert(
            "Camera permission denied or camera unavailable."
        );
    }
}


// ===============================
// CAMERA LOOP
// ===============================

async function cameraLoop() {

    if (!isCameraRunning) {
        return;
    }

    webcam.update();

    await predict(webcam.canvas);

    window.requestAnimationFrame(
        cameraLoop
    );
}


// ===============================
// STOP CAMERA
// ===============================

stopCameraBtn.addEventListener(
    "click",
    stopCamera
);


function stopCamera() {

    isCameraRunning = false;

    if (webcam) {

        webcam.stop();
        webcam = null;
    }

    cameraContainer.innerHTML = "";

    startCameraBtn.disabled = false;
    stopCameraBtn.disabled = true;

    status.innerText =
        "Camera stopped.";
}


// ===============================
// UPLOAD IMAGE
// ===============================

imageUpload.addEventListener(
    "change",
    function(event) {

        const file =
            event.target.files[0];

        if (!file) {
            return;
        }

        // Stop camera
        if (isCameraRunning) {
            stopCamera();
        }

        const reader =
            new FileReader();

        reader.onload = function(e) {

            uploadedImage.src =
                e.target.result;

            uploadedImage.style.display =
                "block";

            uploadedImage.onload =
                async function() {

                    status.innerText =
                        "Analyzing image...";

                    await predict(
                        uploadedImage
                    );
                };
        };

        reader.readAsDataURL(file);
    }
);


// ===============================
// PREDICTION
// ===============================

async function predict(image) {

    if (!model) {
        return;
    }

    try {

        const predictions =
            await model.predict(image);

        displayPredictions(
            predictions
        );


        // Find highest prediction

        let highest =
            predictions[0];

        predictions.forEach(
            prediction => {

                if (
                    prediction.probability >
                    highest.probability
                ) {

                    highest =
                        prediction;
                }
            }
        );


        const confidence =
            highest.probability * 100;


        if (confidence >= 60) {

            result.innerHTML = `

                <div class="attendance-result">

                    <div style="font-size:40px;">
                        ✅
                    </div>

                    <div>
                        ${highest.className}
                    </div>

                    <div style="
                        font-size:16px;
                        margin-top:8px;
                    ">
                        Confidence:
                        ${confidence.toFixed(1)}%
                    </div>

                </div>
            `;

            status.innerText =
                "Attendance Identified ✓";

        } else {

            result.innerHTML = `

                <div style="
                    padding:20px;
                    background:#fff4bf;
                    border-radius:15px;
                ">

                    ⚠️ Student not identified

                    <br><br>

                    Confidence:
                    ${confidence.toFixed(1)}%

                </div>
            `;
        }

    } catch (error) {

        console.error(
            "Prediction Error:",
            error
        );

        status.innerText =
            "Prediction failed.";
    }
}


// ===============================
// SHOW PREDICTIONS
// ===============================

function displayPredictions(
    predictions
) {

    predictionContainer.innerHTML = "";

    predictions.sort(
        (a, b) =>
            b.probability -
            a.probability
    );


    predictions.forEach(
        prediction => {

            const percentage =
                prediction.probability * 100;


            const item =
                document.createElement("div");

            item.className =
                "prediction-item";


            item.innerHTML = `

                <div class="prediction-name">

                    ${prediction.className}

                    <span style="float:right;">
                        ${percentage.toFixed(1)}%
                    </span>

                </div>

                <div class="progress">

                    <div
                        class="progress-bar"
                        style="
                            width:${percentage}%
                        ">
                    </div>

                </div>

            `;

            predictionContainer.appendChild(
                item
            );
        }
    );
}