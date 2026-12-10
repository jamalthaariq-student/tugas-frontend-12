const setFieldError = (inputElem, message) => {
    if (!inputElem) return;
    const formGroup = inputElem.closest('.form-group');
    const errorElem = formGroup ? formGroup.querySelector('.error-text') : null;
    if (errorElem) errorElem.textContent = message;
    inputElem.classList.toggle('input-error', Boolean(message));
};

export const validateLoginForm = () => {
    let isValid = true;

    const usernameInput = document.querySelector('#login-username');
    const passwordInput = document.querySelector('#login-password');

    const username = usernameInput ? usernameInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';

    if (!username) {
        setFieldError(usernameInput, 'Username wajib diisi.');
        isValid = false;
    } else {
        setFieldError(usernameInput, '');
    }

    if (!password) {
        setFieldError(passwordInput, 'Kata sandi wajib diisi.');
        isValid = false;
    } else {
        setFieldError(passwordInput, '');
    }

    return isValid;
};

export const validateRegisterForm = () => {
    let isValid = true;

    const usernameInput = document.querySelector('#reg-username');
    const emailInput = document.querySelector('#reg-email');
    const passwordInput = document.querySelector('#reg-password');
    const roleInput = document.querySelector('#reg-role');

    const username = usernameInput ? usernameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';
    const role = roleInput ? roleInput.value : 'user';

    // 1. Validasi Username (selaras dengan UserRegisterSchema Marshmallow)
    if (!username) {
        setFieldError(usernameInput, 'Username wajib diisi.');
        isValid = false;
    } else if (username.length < 4 || username.length > 30) {
        setFieldError(usernameInput, 'Username harus 4 hingga 30 karakter.');
        isValid = false;
    } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        setFieldError(usernameInput, 'Username hanya boleh huruf, angka, dan underscore (_).');
        isValid = false;
    } else if (['root', 'superuser', 'system'].includes(username.toLowerCase())) {
        setFieldError(usernameInput, `Username '${username}' tidak diperbolehkan.`);
        isValid = false;
    } else {
        setFieldError(usernameInput, '');
    }

    // 2. Validasi Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
        setFieldError(emailInput, 'Alamat email wajib diisi.');
        isValid = false;
    } else if (!emailRegex.test(email)) {
        setFieldError(emailInput, 'Format email tidak valid.');
        isValid = false;
    } else {
        setFieldError(emailInput, '');
    }

    // 3. Validasi Password (minimal 8 karakter sesuai Marshmallow)
    if (!password) {
        setFieldError(passwordInput, 'Kata sandi wajib diisi.');
        isValid = false;
    } else if (password.length < 8) {
        setFieldError(passwordInput, 'Password minimal harus 8 karakter.');
        isValid = false;
    } else {
        setFieldError(passwordInput, '');
    }

    // 4. Validasi Role
    if (roleInput) {
        if (!['user', 'admin'].includes(role)) {
            setFieldError(roleInput, "Role hanya boleh 'user' atau 'admin'.");
            isValid = false;
        } else {
            setFieldError(roleInput, '');
        }
    }

    return isValid;
};

export const validateLandForm = () => {
    let isValid = true;

    const landNameInput = document.querySelector('#land-name');
    const soilTypeInput = document.querySelector('#soil-type');
    const areaSizeInput = document.querySelector('#area-size');
    const locationInput = document.querySelector('#location');

    const landName = landNameInput ? landNameInput.value.trim() : '';
    const soilType = soilTypeInput ? soilTypeInput.value.trim() : '';
    const areaSize = areaSizeInput ? parseFloat(areaSizeInput.value) : NaN;
    const location = locationInput ? locationInput.value.trim() : '';

    if (!landName || landName.length < 3) {
        setFieldError(landNameInput, 'Nama lahan wajib diisi (minimal 3 karakter).');
        isValid = false;
    } else {
        setFieldError(landNameInput, '');
    }

    if (!soilType) {
        setFieldError(soilTypeInput, 'Jenis tanah wajib dipilih.');
        isValid = false;
    } else {
        setFieldError(soilTypeInput, '');
    }

    if (Number.isNaN(areaSize) || areaSize <= 0) {
        setFieldError(areaSizeInput, 'Luas lahan harus berupa angka lebih dari 0.');
        isValid = false;
    } else {
        setFieldError(areaSizeInput, '');
    }

    if (!location || location.length < 3) {
        setFieldError(locationInput, 'Lokasi lahan wajib diisi (minimal 3 karakter).');
        isValid = false;
    } else {
        setFieldError(locationInput, '');
    }

    return isValid;
};